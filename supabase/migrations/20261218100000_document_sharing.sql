-- Migration 11: the Documents tab (PRODUCT D41, DATA_MODEL DM37).
-- The owner shares one paper with one person, people ask to see papers, and the contractor approves,
-- rejects or asks for changes to each drawing. Rules mirrored in apps/mobile/src/features/documents/utils/document-rules.ts: change both.

-- ---------- who sees a paper: the section's default, unless the owner set it for that person ----------

create table public.document_access (
  project_id uuid not null references public.project (id),
  type text not null,  -- a document type, so the choice carries over to new versions
  user_id uuid not null references public.profile (id),
  allowed boolean not null,
  set_by uuid not null default auth.uid() references public.profile (id),
  set_at timestamptz not null default now(),
  primary key (project_id, type, user_id)
);

-- Owner: everything. Contractor: always the drawings, which they approve. Everyone else: the owner's
-- choice for that paper, else the default (ownership and survey papers private, the rest by DM10).
create or replace function public.can_see_document(p_project uuid, p_type text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case
    when public.role_in(p_project) is null then false
    when public.role_in(p_project) = 'owner' then true
    when public.role_in(p_project) = 'contractor' and public.document_section(p_type) = 'drawings' then true
    else coalesce(
      (select allowed from public.document_access where project_id = p_project and type = p_type and user_id = auth.uid()),
      public.document_section(p_type) not in ('ownership', 'survey') and public.can_see_documents(p_project))
  end
$$;

-- The names of every paper in a project, so members can ask for the ones they can't open.
create function public.document_types(p_project uuid) returns table (type text, can_see boolean)
language sql stable security definer set search_path = '' as $$
  select distinct d.type, public.can_see_document(p_project, d.type)
  from public.document d where d.project_id = p_project and public.is_member(p_project)
$$;

-- ---------- notifications: an event can be meant for one person (and the owner) ----------

alter table public.activity_event add column for_user uuid references public.profile (id);
drop policy activity_event_select on public.activity_event;
create policy activity_event_select on public.activity_event for select to authenticated
  using (public.is_member(project_id) and (not is_money or public.can_see_money(project_id))
    and (for_user is null or for_user = auth.uid() or public.role_in(project_id) = 'owner'));

-- ---------- asking to see a paper ----------

create table public.document_request (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.project (id),
  type text not null,
  user_id uuid not null default auth.uid() references public.profile (id),
  state text not null default 'asked' check (state in ('asked', 'granted', 'declined')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create unique index document_request_open on public.document_request (project_id, type, user_id) where state = 'asked';

create function public.ask_document(p_project uuid, p_type text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if public.role_in(p_project) is null or public.role_in(p_project) = 'owner' then
    raise exception 'only a member who is not the owner asks to see a paper' using errcode = '42501';
  end if;
  if not exists (select 1 from public.document where project_id = p_project and type = p_type) then
    raise exception 'there is no such paper' using errcode = '23514';
  end if;
  if public.can_see_document(p_project, p_type) then
    raise exception 'you can already see this paper' using errcode = '23514';
  end if;
  insert into public.document_request (project_id, type) values (p_project, p_type)
  on conflict (project_id, type, user_id) where state = 'asked' do nothing
  returning id into v_id;
  if v_id is null then return; end if;  -- already asked
  insert into public.activity_event (project_id, actor_id, type, subject_id, payload, for_user)
  values (p_project, auth.uid(), 'document_asked', v_id, jsonb_build_object('type', p_type), auth.uid());
end $$;

-- The owner lets one person see one paper, or not. Answers that person's open request, if any.
create function public.share_document(p_project uuid, p_type text, p_user uuid, p_allowed boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_role text;
begin
  if public.role_in(p_project) is distinct from 'owner' then
    raise exception 'only the owner shares papers' using errcode = '42501';
  end if;
  select role into v_role from public.membership where project_id = p_project and user_id = p_user and ended_at is null;
  if v_role is null or v_role = 'owner' then
    raise exception 'share with someone else on the project' using errcode = '23514';
  end if;
  if v_role = 'contractor' and public.document_section(p_type) = 'drawings' then
    raise exception 'the contractor always sees the drawings they approve' using errcode = '23514';
  end if;
  insert into public.document_access (project_id, type, user_id, allowed) values (p_project, p_type, p_user, p_allowed)
  on conflict (project_id, type, user_id) do update set allowed = excluded.allowed, set_by = auth.uid(), set_at = now();
  update public.document_request set state = case when p_allowed then 'granted' else 'declined' end, decided_at = now()
  where project_id = p_project and type = p_type and user_id = p_user and state = 'asked';
  insert into public.activity_event (project_id, actor_id, type, subject_id, payload, for_user)
  values (p_project, auth.uid(), 'document_shared', p_user, jsonb_build_object('type', p_type, 'allowed', p_allowed), p_user);
end $$;

-- ---------- the contractor's decision on each drawing ----------

create table public.document_review (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null unique references public.document (id),  -- one decision per version
  project_id uuid not null references public.project (id),
  reviewer_id uuid not null default auth.uid() references public.profile (id),
  decision text not null check (decision in ('approved', 'rejected', 'changes')),
  note text check (note is null or length(note) <= 1000),
  created_at timestamptz not null default now(),
  check (decision <> 'changes' or length(trim(coalesce(note, ''))) > 0)  -- say what to change
);

-- Approving every needed drawing (after the owner's part) finishes setup, like approve_drawings().
create function public.review_document(p_document uuid, p_decision text, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare d public.document;
begin
  select * into d from public.document where id = p_document;
  if d.id is null or public.role_in(d.project_id) is distinct from 'contractor' then
    raise exception 'only the contractor decides on drawings' using errcode = '42501';
  end if;
  if public.document_section(d.type) <> 'drawings' then
    raise exception 'only drawings are approved' using errcode = '23514';
  end if;
  if exists (select 1 from public.document where project_id = d.project_id and type = d.type and version > d.version) then
    raise exception 'a newer version is in' using errcode = '23514';
  end if;
  insert into public.document_review (document_id, project_id, decision, note)
  values (d.id, d.project_id, p_decision, nullif(trim(p_note), ''));
  insert into public.activity_event (project_id, actor_id, type, subject_id, payload)
  values (d.project_id, auth.uid(), 'document_reviewed', d.id,
          jsonb_build_object('type', d.type, 'version', d.version, 'decision', p_decision));
  if p_decision = 'approved' and public.owner_setup_done(d.project_id) and not exists (
    select 1 from unnest(array['architectural_drawings', 'structural_drawings']) t
    where not exists (select 1 from public.document x join public.document_review r on r.document_id = x.id
      where x.project_id = d.project_id and x.type = t and r.decision = 'approved'
        and x.version = (select max(version) from public.document where project_id = d.project_id and type = t))) then
    update public.project set drawings_approved_at = now() where id = d.project_id and drawings_approved_at is null;
  end if;
end $$;

-- Setup's one-tap approval also approves each drawing's newest version, so the Documents tab agrees.
create or replace function public.approve_drawings(p_project uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if public.role_in(p_project) is distinct from 'contractor' then
    raise exception 'only the contractor approves the drawings' using errcode = '42501';
  end if;
  if not public.owner_setup_done(p_project) then
    raise exception 'the owner has not finished setup' using errcode = '23514';
  end if;
  update public.project set drawings_approved_at = now()
  where id = p_project and drawings_approved_at is null;
  insert into public.document_review (document_id, project_id, decision)
  select d.id, p_project, 'approved' from public.document d
  where d.project_id = p_project and public.document_section(d.type) = 'drawings'
    and d.version = (select max(version) from public.document where project_id = p_project and type = d.type)
  on conflict (document_id) do nothing;
end $$;

-- Projects whose drawings were approved before this migration: record that approval on each drawing.
insert into public.document_review (document_id, project_id, reviewer_id, decision, created_at)
select d.id, d.project_id, m.user_id, 'approved', p.drawings_approved_at
from public.document d
join public.project p on p.id = d.project_id and p.drawings_approved_at is not null
join public.membership m on m.project_id = d.project_id and m.role = 'contractor' and m.ended_at is null
where public.document_section(d.type) = 'drawings'
  and d.version = (select max(version) from public.document where project_id = d.project_id and type = d.type)
on conflict (document_id) do nothing;

-- ---------- row-level security: read here, write through the functions above ----------

alter table public.document_access enable row level security;
alter table public.document_request enable row level security;
alter table public.document_review enable row level security;
revoke all on public.document_access, public.document_request, public.document_review from anon, authenticated;
grant select on public.document_access, public.document_request, public.document_review to authenticated;

create policy document_access_select on public.document_access for select to authenticated
  using (user_id = auth.uid() or public.role_in(project_id) = 'owner');
create policy document_request_select on public.document_request for select to authenticated
  using (user_id = auth.uid() or public.role_in(project_id) = 'owner');
create policy document_review_select on public.document_review for select to authenticated
  using (exists (select 1 from public.document d where d.id = document_id));

revoke execute on function public.document_types(uuid), public.ask_document(uuid, text),
  public.share_document(uuid, text, uuid, boolean), public.review_document(uuid, text, text) from public, anon;
grant execute on function public.document_types(uuid), public.ask_document(uuid, text),
  public.share_document(uuid, text, uuid, boolean), public.review_document(uuid, text, text) to authenticated;

-- ---------- files: CAD drawings, spreadsheets and Word files too ----------

update storage.buckets set allowed_mime_types = array[
  'application/pdf', 'image/jpeg', 'image/png', 'image/heic', 'image/webp',
  'image/vnd.dwg', 'application/acad', 'application/dwg', 'image/vnd.dxf',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/octet-stream'  -- what phones report for CAD files; the bucket is private and nothing runs them
] where id = 'documents';
