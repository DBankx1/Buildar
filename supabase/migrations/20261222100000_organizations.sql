-- Migration 15: organisations, stage 1 (DM41). Companies own and take part in projects; people still hold every
-- project permission through membership. Company functions (create, invite, assign, leave, transfer) come in stage 2.

-- ---------- tables ----------

create table public.organization (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  type text not null check (type in ('personal', 'company')),
  created_by uuid not null default auth.uid() references public.profile (id),
  created_at timestamptz not null default now()
);
create unique index organization_one_personal on public.organization (created_by) where type = 'personal';

create table public.organization_member (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organization (id),
  user_id uuid not null references public.profile (id),
  role text not null check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  ended_at timestamptz  -- people leave, history stays (DM11)
);
create unique index organization_member_active_uniq on public.organization_member (organization_id, user_id) where ended_at is null;
create index organization_member_user on public.organization_member (user_id) where ended_at is null;

-- One row per company per project. Capacities are labels and grant nothing (DM41).
create table public.project_organization (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.project (id),
  organization_id uuid not null references public.organization (id),
  capacities text[] not null check (cardinality(capacities) > 0
    and capacities <@ array['client', 'construction_company', 'surveyor', 'consultant', 'supplier', 'other']),
  status text not null check (status in ('invited', 'active', 'suspended', 'ended')),
  invited_by uuid references public.profile (id),
  created_at timestamptz not null default now(),
  ended_at timestamptz,
  check ((status = 'ended') = (ended_at is not null))
);
create unique index project_organization_live_uniq on public.project_organization (project_id, organization_id) where status <> 'ended';
create index project_organization_org on public.project_organization (organization_id) where status <> 'ended';

alter table public.project
  add column owner_organization_id uuid references public.organization (id),
  add column created_by uuid default auth.uid() references public.profile (id);
alter table public.membership add column organization_id uuid references public.organization (id);  -- null: here as themselves

-- One owner at a time, not one ever: an ended owner can be replaced (DM41 transfer and "name a new owner").
drop index public.membership_one_owner;
create unique index membership_one_owner on public.membership (project_id) where role = 'owner' and ended_at is null;

-- ---------- helpers ----------
-- security definer so policies can read memberships without recursing into their own RLS.

create function public.org_role(p_org uuid) returns text
language sql stable security definer set search_path = '' as $$
  select role from public.organization_member
  where organization_id = p_org and user_id = auth.uid() and ended_at is null
$$;

create function public.my_workspace() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.organization where created_by = auth.uid() and type = 'personal'
$$;

-- A company's name: its members, and members of any project it takes part in (DM41).
create function public.can_see_organization(p_org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.org_role(p_org) is not null or exists (
    select 1 from public.project_organization po
    where po.organization_id = p_org and po.status <> 'ended' and public.is_member(po.project_id)
  )
$$;

-- ---------- backfill (before the not-null and the old column go) ----------

insert into public.organization (name, type, created_by) select 'Personal', 'personal', id from public.profile;
insert into public.organization_member (organization_id, user_id, role)
  select id, created_by, 'owner' from public.organization where type = 'personal';
update public.project p set owner_organization_id = o.id, created_by = p.owner_id
  from public.organization o where o.created_by = p.owner_id and o.type = 'personal';
insert into public.project_organization (project_id, organization_id, capacities, status, invited_by, created_at)
  select id, owner_organization_id, array['client'], 'active', created_by, created_at from public.project;
update public.membership m set organization_id = p.owner_organization_id
  from public.project p where p.id = m.project_id and m.role = 'owner';

-- ---------- ownership moves from a person to an organisation ----------

drop policy project_select on public.project;
drop policy project_insert on public.project;
alter table public.project drop column owner_id;
alter table public.project
  alter column owner_organization_id set not null,
  alter column owner_organization_id set default public.my_workspace(),
  alter column created_by set not null;
create index project_owner_organization on public.project (owner_organization_id);

-- created_at = now() only holds inside the creating transaction: insert ... returning runs before the owner membership is visible.
create policy project_select on public.project for select to authenticated
  using (public.is_member(id) or (created_by = auth.uid() and created_at = now()));
create policy project_insert on public.project for insert to authenticated
  with check (created_by = auth.uid() and public.org_role(owner_organization_id) in ('owner', 'admin'));

-- ---------- triggers ----------

-- Every person gets a personal workspace, so people and companies own projects the same way.
create function public.add_personal_workspace() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_org uuid;
begin
  insert into public.organization (name, type, created_by) values ('Personal', 'personal', new.id) returning id into v_org;
  insert into public.organization_member (organization_id, user_id, role) values (v_org, new.id, 'owner');
  return new;
end $$;
create trigger profile_add_workspace after insert on public.profile
  for each row execute function public.add_personal_workspace();

-- New project: the owning organisation takes part as the client, and the creator becomes the owner member on its behalf.
create or replace function public.add_owner_membership() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.project_organization (project_id, organization_id, capacities, status, invited_by)
    values (new.id, new.owner_organization_id, array['client'], 'active', new.created_by);
  insert into public.membership (project_id, user_id, role, organization_id)
    values (new.id, new.created_by, 'owner', new.owner_organization_id);
  return new;
end $$;

-- On whose behalf: a company named on a live membership takes part in the project, and the person belongs to it.
-- Backstop for every function that writes memberships, ours included.
create function public.check_membership_organization() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.organization_id is null or new.ended_at is not null then return new; end if;
  if not exists (select 1 from public.organization_member
                 where organization_id = new.organization_id and user_id = new.user_id and ended_at is null) then
    raise exception 'This person is not a member of that organisation' using errcode = '23514';
  end if;
  if not exists (select 1 from public.project_organization
                 where organization_id = new.organization_id and project_id = new.project_id and status = 'active') then
    raise exception 'That organisation does not take part in this project' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger membership_check_organization before insert or update of organization_id on public.membership
  for each row execute function public.check_membership_organization();

-- ---------- row-level security ----------
-- Read only for now: companies are written by the stage 2 functions. Belonging to a company grants no project data.

alter table public.organization enable row level security;
alter table public.organization_member enable row level security;
alter table public.project_organization enable row level security;
revoke all on public.organization, public.organization_member, public.project_organization from anon, authenticated;
grant select on public.organization, public.organization_member, public.project_organization to authenticated;

create policy organization_select on public.organization for select to authenticated using (public.can_see_organization(id));
create policy organization_member_select on public.organization_member for select to authenticated
  using (public.org_role(organization_id) is not null);
create policy project_organization_select on public.project_organization for select to authenticated
  using (public.is_member(project_id) or public.org_role(organization_id) in ('owner', 'admin'));
