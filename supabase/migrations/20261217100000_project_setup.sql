-- Migration 10: project setup (PRODUCT D40, DATA_MODEL DM36).
-- Before a contractor is invited, the owner approves a budget and adds the papers for the land.
-- The contractor's first job is approving the drawings; that finishes setup.
-- The section and "needed" rules here are mirrored in apps/mobile/src/features/setup/utils/setup.ts: change both.

alter table public.project
  add column budget_approved_at timestamptz,
  add column drawings_approved_at timestamptz;  -- by the project's contractor, the only one who can
-- Not in the project update grant: only approve_budget() and approve_drawings() set them.

-- Projects that already have a contractor were started before setup existed: count them as set up.
update public.project p set budget_approved_at = p.created_at, drawings_approved_at = p.created_at
where exists (select 1 from public.membership m where m.project_id = p.id and m.role = 'contractor');

-- ---------- sections: which setup section a document type belongs to ----------

create function public.document_section(p_type text) returns text
language sql immutable set search_path = '' as $$
  select case
    when p_type in ('purchase_record', 'deed_of_assignment', 'c_of_o') then 'ownership'
    when p_type in ('survey_plan', 'soil_test') then 'survey'
    when p_type in ('architectural_drawings', 'structural_drawings', 'mep_drawings') then 'drawings'
    when p_type in ('building_approval', 'fee_receipts', 'environmental_clearance') then 'permits'
    else 'other'
  end
$$;

-- Ownership and survey papers stay with the owner; everything else follows can_see_documents (D17, D40).
create function public.can_see_document(p_project uuid, p_type text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case
    when public.role_in(p_project) = 'owner' then true
    when public.document_section(p_type) in ('ownership', 'survey') then false
    else public.can_see_documents(p_project)
  end
$$;

drop policy document_select on public.document;
create policy document_select on public.document for select to authenticated
  using (public.can_see_document(project_id, type));

drop policy document_insert on public.document;
create policy document_insert on public.document for insert to authenticated
  with check (uploaded_by = auth.uid() and (
    public.role_in(project_id) = 'owner'
    or (public.role_in(project_id) = 'contractor' and public.document_section(type) not in ('ownership', 'survey'))));

-- A file can be read only by someone who can see its document row (that row's RLS does the check).
drop policy documents_files_select on storage.objects;
create policy documents_files_select on storage.objects for select to authenticated
  using (bucket_id = 'documents' and exists (select 1 from public.document d where d.file_path = storage.objects.name));

create or replace function public.log_document_view(p_document uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare d public.document;
begin
  select * into d from public.document where id = p_document;
  if d.id is null or not public.can_see_document(d.project_id, d.type) then
    raise exception 'no access to this document' using errcode = '42501';
  end if;
  insert into public.document_view (document_id, viewer_id) values (p_document, auth.uid());
end $$;

-- ---------- setup ----------

-- The owner's part is done: budget approved, at least one ownership paper, and every needed paper.
create function public.owner_setup_done(p_project uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_member(p_project)
    and coalesce((select budget_approved_at is not null from public.project where id = p_project), false)
    and exists (select 1 from public.document where project_id = p_project and public.document_section(type) = 'ownership')
    and (select count(distinct type) from public.document where project_id = p_project
         and type in ('survey_plan', 'architectural_drawings', 'structural_drawings', 'building_approval')) = 4
$$;

-- The owner approves the whole budget at once: one amount in kobo per stage, in stage order.
create function public.approve_budget(p_project uuid, p_amounts bigint[]) returns void
language plpgsql security definer set search_path = '' as $$
declare v_stages uuid[];
begin
  if public.role_in(p_project) is distinct from 'owner' then
    raise exception 'only the owner approves the budget' using errcode = '42501';
  end if;
  if (select budget_approved_at from public.project where id = p_project) is not null then
    raise exception 'the budget is already approved' using errcode = '23514';
  end if;
  select array_agg(id order by position) into v_stages from public.stage where project_id = p_project;
  if cardinality(p_amounts) is distinct from cardinality(v_stages)
     or exists (select 1 from unnest(p_amounts) a where a is null or a < 0)
     or (select sum(a) from unnest(p_amounts) a) <= 0 then
    raise exception 'give one amount per stage, none below zero, adding up to more than zero' using errcode = '23514';
  end if;
  insert into public.stage_budget (stage_id, project_id, amount_kobo)
  select s, p_project, a from unnest(v_stages, p_amounts) as x (s, a)
  on conflict (stage_id) do update set amount_kobo = excluded.amount_kobo;
  update public.project set budget_approved_at = now() where id = p_project;
end $$;

-- The contractor approves the drawings, which finishes setup. Only once the owner's part is done.
create function public.approve_drawings(p_project uuid) returns void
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
end $$;

revoke execute on function public.approve_budget(uuid, bigint[]), public.approve_drawings(uuid) from public, anon;
grant execute on function public.approve_budget(uuid, bigint[]), public.approve_drawings(uuid) to authenticated;

-- A contractor is invited only after the owner's part of setup (D40).
create function public.check_contractor_invite() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.role = 'contractor' and not public.owner_setup_done(new.project_id) then
    raise exception 'approve the budget and add the needed papers before inviting a contractor' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger invite_contractor_after_setup before insert on public.invite
  for each row execute function public.check_contractor_invite();
