-- Migration 1: profiles, projects, memberships, invites + access helpers.
-- See docs/DATA_MODEL.md (DM4, DM10, DM11, DM18). Nothing here is hard-deleted.

-- ---------- tables ----------

create table public.profile (
  id uuid primary key references auth.users (id),
  -- Same format as auth.users.phone: country code + number, digits only, no '+' (e.g. 2348012345678).
  phone text unique,
  name text,
  created_at timestamptz not null default now()
);

create table public.project (
  id uuid primary key default gen_random_uuid(),  -- clients may send their own id (offline, PRODUCT D36)
  owner_id uuid not null default auth.uid() references public.profile (id),
  name text not null check (length(trim(name)) > 0),
  site_lat double precision check (site_lat between -90 and 90),
  site_lng double precision check (site_lng between -180 and 180),
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now()
);

create table public.membership (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.project (id),
  user_id uuid not null references public.profile (id),
  role text not null check (role in ('owner', 'contractor', 'surveyor', 'viewer')),
  can_see_money boolean not null default false,      -- grant for surveyor/viewer (DM10)
  can_see_documents boolean not null default false,  -- grant for surveyor/viewer (DM10)
  created_at timestamptz not null default now(),
  ended_at timestamptz                               -- set when someone leaves; history stays (DM11)
);
create unique index membership_active_uniq on public.membership (project_id, user_id) where ended_at is null;
create unique index membership_one_owner on public.membership (project_id) where role = 'owner';  -- DM4

create table public.invite (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.project (id),
  phone text not null check (phone ~ '^[1-9][0-9]{7,14}$'),
  role text not null check (role in ('contractor', 'surveyor', 'viewer')),
  invited_by uuid not null default auth.uid() references public.profile (id),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  accepted_at timestamptz,
  cancelled_at timestamptz
);

-- ---------- access helpers (used by every later policy) ----------
-- security definer so policies can read membership without recursing into its own RLS.

create function public.role_in(p_project uuid) returns text
language sql stable security definer set search_path = '' as $$
  select role from public.membership
  where project_id = p_project and user_id = auth.uid() and ended_at is null
$$;

create function public.is_member(p_project uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.role_in(p_project) is not null
$$;

create function public.can_see_money(p_project uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(bool_or(role in ('owner', 'contractor') or can_see_money), false)
  from public.membership
  where project_id = p_project and user_id = auth.uid() and ended_at is null
$$;

create function public.can_see_documents(p_project uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(bool_or(role in ('owner', 'contractor') or can_see_documents), false)
  from public.membership
  where project_id = p_project and user_id = auth.uid() and ended_at is null
$$;

-- ---------- triggers ----------

-- New project: its creator becomes the owner member.
create function public.add_owner_membership() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.membership (project_id, user_id, role) values (new.id, new.owner_id, 'owner');
  return new;
end $$;
create trigger project_add_owner after insert on public.project
  for each row execute function public.add_owner_membership();

-- Invite to a phone that already has an account: join immediately (DM18).
create function public.accept_invite_if_user_exists() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_user uuid;
begin
  select id into v_user from public.profile where phone = new.phone;
  if v_user is not null then
    insert into public.membership (project_id, user_id, role) values (new.project_id, v_user, new.role)
      on conflict (project_id, user_id) where ended_at is null do nothing;
    new.accepted_at := now();
  end if;
  return new;
end $$;
create trigger invite_accept_existing before insert on public.invite
  for each row execute function public.accept_invite_if_user_exists();

-- New sign-up: create the profile, then accept any live invites for that phone (DM18).
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare inv record;
begin
  insert into public.profile (id, phone, name) values (new.id, new.phone, new.raw_user_meta_data ->> 'name');
  for inv in
    select * from public.invite
    where phone = new.phone and accepted_at is null and cancelled_at is null and expires_at > now()
  loop
    insert into public.membership (project_id, user_id, role) values (inv.project_id, new.id, inv.role)
      on conflict (project_id, user_id) where ended_at is null do nothing;
    update public.invite set accepted_at = now() where id = inv.id;
  end loop;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- row-level security ----------
-- No DELETE policy anywhere: rows are never hard-deleted.
-- Column-level UPDATE grants stop clients changing ids, owners, roles or phone numbers.

alter table public.profile enable row level security;
alter table public.project enable row level security;
alter table public.membership enable row level security;
alter table public.invite enable row level security;

revoke all on public.profile, public.project, public.membership, public.invite from anon, authenticated;
grant select on public.profile, public.project, public.membership, public.invite to authenticated;
grant insert on public.project, public.invite to authenticated;
grant update (name) on public.profile to authenticated;
grant update (name, site_lat, site_lng, status) on public.project to authenticated;
grant update (can_see_money, can_see_documents, ended_at) on public.membership to authenticated;
grant update (cancelled_at) on public.invite to authenticated;

-- profile: yourself, and people you share an active project with.
create policy profile_select on public.profile for select to authenticated using (
  id = auth.uid() or exists (
    select 1 from public.membership m
    where m.user_id = profile.id and m.ended_at is null and public.is_member(m.project_id)
  )
);
create policy profile_update on public.profile for update to authenticated using (id = auth.uid());

-- project: members read; anyone signed in can create one they own; only the owner edits.
-- owner_id check: insert ... returning runs before the owner membership trigger is visible.
create policy project_select on public.project for select to authenticated using (owner_id = auth.uid() or public.is_member(id));
create policy project_insert on public.project for insert to authenticated with check (owner_id = auth.uid());
create policy project_update on public.project for update to authenticated using (public.role_in(id) = 'owner');

-- membership: members see who is on the project; the owner grants access or ends others' membership.
create policy membership_select on public.membership for select to authenticated using (public.is_member(project_id));
create policy membership_update on public.membership for update to authenticated
  using (public.role_in(project_id) = 'owner' and role <> 'owner' and ended_at is null)
  with check (public.role_in(project_id) = 'owner' and role <> 'owner');

-- invite: owner only.
create policy invite_select on public.invite for select to authenticated using (public.role_in(project_id) = 'owner');
create policy invite_insert on public.invite for insert to authenticated
  with check (public.role_in(project_id) = 'owner' and invited_by = auth.uid());
create policy invite_update on public.invite for update to authenticated
  using (public.role_in(project_id) = 'owner' and accepted_at is null);
