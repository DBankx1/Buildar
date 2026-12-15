-- Migration 2: stages, checklist items/results, default Nigerian residential template.
-- See docs/DATA_MODEL.md (DM2, DM5, DM17). Stage budgets live in the money migration so
-- viewers without money access (DM10) never see them.

-- ---------- default template (reference data, copied into each new project) ----------

create table public.default_stage (
  position int primary key,
  name text not null,
  checklist text[] not null
);
alter table public.default_stage enable row level security;  -- not exposed to clients
revoke all on public.default_stage from anon, authenticated;

insert into public.default_stage (position, name, checklist) values
(1, 'Site clearing', array[
  'Site cleared of vegetation and debris',
  'Boundary beacons located and intact',
  'Materials storage and site access set up']),
(2, 'Setting out', array[
  'Building lines match the approved drawing',
  'Setbacks from boundaries match the approval',
  'Corners square (3-4-5 check)',
  'Profile boards fixed and level']),
(3, 'Foundation', array[
  'Trench width and depth match the drawing',
  'Trench bottom firm, level and free of water',
  'Blinding laid',
  'Reinforcement size and spacing match the drawing',
  'Concrete poured and cured, no honeycombing']),
(4, 'DPC', array[
  'Substructure blockwork up to DPC level',
  'Filling compacted in layers',
  'Anti-termite treatment applied',
  'Damp-proof membrane laid',
  'Oversite concrete laid and level']),
(5, 'Blockwork to lintel', array[
  'Blocks of the specified size and quality',
  'Walls plumb and in line',
  'Mortar joints full and even',
  'Openings match the drawing']),
(6, 'Lintel', array[
  'Formwork level and well supported',
  'Reinforcement matches the drawing',
  'Concrete poured and cured',
  'Lintel bears far enough onto walls']),
(7, 'Blockwork to roof', array[
  'Walls plumb and in line',
  'Column reinforcement continuous and as drawn',
  'Columns cast and cured',
  'Wall height matches the drawing']),
(8, 'Decking / slab', array[
  'Formwork and props adequate',
  'Reinforcement spacing and cover match the drawing',
  'Electrical conduits and plumbing sleeves laid before casting',
  'Concrete poured in one continuous operation',
  'Slab cured for at least 7 days; props left as the engineer specified']),
(9, 'Roofing', array[
  'Timber treated and sized as drawn',
  'Trusses or rafters spaced as drawn and tied to the wall plate',
  'Roofing sheets fixed with correct overlaps',
  'No leaks after rain']),
(10, 'Plastering', array[
  'Walls wetted before plastering',
  'Plaster thickness even',
  'Corners and edges straight',
  'No cracks or hollow-sounding areas']),
(11, 'Electrical and plumbing', array[
  'Conduits and pipes in place before final finishes',
  'Water pipes pressure-tested with no leaks',
  'Earthing installed',
  'Wiring done by a qualified electrician']),
(12, 'Finishing', array[
  'Tiles level with even joints',
  'Doors and windows open, close and lock properly',
  'Paint even with no patches',
  'Snag list cleared']);

-- ---------- tables ----------

create table public.stage (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.project (id),
  name text not null check (length(trim(name)) > 0),
  position int not null,
  status text not null default 'not_started'
    check (status in ('not_started', 'in_progress', 'submitted', 'approved')),
  planned_start date,
  planned_end date check (planned_end >= planned_start),
  created_at timestamptz not null default now(),
  unique (id, project_id)  -- target for child tables' (stage_id, project_id) foreign keys
);

-- project_id is repeated on child rows so offline sync can filter by project without joins;
-- the composite foreign key stops a client from attaching a row to the wrong project.
create table public.checklist_item (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  stage_id uuid not null,
  label text not null check (length(trim(label)) > 0),
  position int not null,
  created_at timestamptz not null default now(),
  foreign key (stage_id, project_id) references public.stage (id, project_id) on delete cascade,
  unique (id, project_id)
);

-- Append-only (DM5): a re-check is a new row. Fail photo is enforced once evidence exists (migration 3).
create table public.checklist_result (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  checklist_item_id uuid not null,
  result text not null check (result in ('pass', 'fail', 'na')),
  note text,
  recorded_by uuid not null default auth.uid() references public.profile (id),
  created_at timestamptz not null default now(),
  foreign key (checklist_item_id, project_id) references public.checklist_item (id, project_id),
  check (result <> 'fail' or coalesce(length(trim(note)), 0) > 0)  -- coalesce: a NULL check would pass
);

-- ---------- triggers ----------

-- New project: copy the default template's stages and checklist items.
create function public.seed_project_stages() returns trigger
language plpgsql security definer set search_path = '' as $$
declare d record; v_stage uuid;
begin
  for d in select * from public.default_stage order by position loop
    insert into public.stage (project_id, name, position) values (new.id, d.name, d.position)
      returning id into v_stage;
    insert into public.checklist_item (project_id, stage_id, label, position)
      select new.id, v_stage, label, pos from unnest(d.checklist) with ordinality as t(label, pos);
  end loop;
  return new;
end $$;
create trigger project_seed_stages after insert on public.project
  for each row execute function public.seed_project_stages();

-- DM2 status machine. Clients cannot write status directly; only server functions do.
create function public.check_stage_transition() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (old.status, new.status) not in (
    ('not_started', 'in_progress'), ('in_progress', 'submitted'),
    ('submitted', 'approved'), ('submitted', 'in_progress')
  ) then
    raise exception 'invalid stage transition % -> %', old.status, new.status using errcode = '23514';
  end if;
  return new;
end $$;
create trigger stage_status_transition before update of status on public.stage
  for each row when (old.status is distinct from new.status)
  execute function public.check_stage_transition();

-- Contractor (or owner) starts work on a stage.
create function public.start_stage(p_stage uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.stage set status = 'in_progress'
  where id = p_stage and status = 'not_started'
    and public.role_in(project_id) in ('owner', 'contractor');
  if not found then
    raise exception 'stage not found, already started, or not allowed' using errcode = '42501';
  end if;
end $$;
revoke execute on function public.start_stage(uuid) from public, anon;
grant execute on function public.start_stage(uuid) to authenticated;

-- ---------- row-level security ----------

alter table public.stage enable row level security;
alter table public.checklist_item enable row level security;
alter table public.checklist_result enable row level security;

revoke all on public.stage, public.checklist_item, public.checklist_result from anon, authenticated;
grant select, insert, delete on public.stage to authenticated;
grant update (name, position, planned_start, planned_end) on public.stage to authenticated;
grant select, insert on public.checklist_item to authenticated;
grant update (label, position) on public.checklist_item to authenticated;
grant select, insert on public.checklist_result to authenticated;

-- stage: members read; owner adds, edits, reorders; owner may remove a stage only before work starts.
-- Once evidence exists (migration 3) its foreign key also blocks the delete.
create policy stage_select on public.stage for select to authenticated using (public.is_member(project_id));
create policy stage_insert on public.stage for insert to authenticated
  with check (public.role_in(project_id) = 'owner' and status = 'not_started');
create policy stage_update on public.stage for update to authenticated using (public.role_in(project_id) = 'owner');
create policy stage_delete on public.stage for delete to authenticated
  using (public.role_in(project_id) = 'owner' and status = 'not_started');

-- checklist items: members read; owner adds and edits.
create policy checklist_item_select on public.checklist_item for select to authenticated
  using (public.is_member(project_id));
create policy checklist_item_insert on public.checklist_item for insert to authenticated
  with check (public.role_in(project_id) = 'owner');
create policy checklist_item_update on public.checklist_item for update to authenticated
  using (public.role_in(project_id) = 'owner');

-- checklist results: members read; contractor or surveyor records (DM5).
create policy checklist_result_select on public.checklist_result for select to authenticated
  using (public.is_member(project_id));
create policy checklist_result_insert on public.checklist_result for insert to authenticated
  with check (public.role_in(project_id) in ('contractor', 'surveyor') and recorded_by = auth.uid());
