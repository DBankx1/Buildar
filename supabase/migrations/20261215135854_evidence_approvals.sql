-- Migration 3: evidence, submissions, decisions, evidence storage bucket.
-- See docs/DATA_MODEL.md (DM2, DM3, DM5, DM13, DM14, DM22) and PRODUCT D2, D9, D26, D33.
-- All three tables are append-only. Clients cannot set server columns (created_at, distance_m).

-- ---------- evidence ----------

create table public.evidence (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  stage_id uuid not null,
  author_id uuid not null default auth.uid() references public.profile (id),
  kind text not null check (kind in ('photo', 'video')),
  -- Storage paths in the 'evidence' bucket: <project_id>/<evidence_id>/<file>.
  media_path text not null,
  original_path text,  -- untouched photo; videos keep only the 720p file (DM13)
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  accuracy_m real check (accuracy_m >= 0),
  captured_at timestamptz not null,  -- device clock: supporting info only (D33)
  checklist_item_id uuid,            -- optional tag (DM14)
  note text,
  distance_m double precision,       -- from the project's pinned site, set by the server (D26)
  created_at timestamptz not null default now(),  -- server clock: authoritative (D33)
  foreign key (stage_id, project_id) references public.stage (id, project_id),
  foreign key (checklist_item_id, project_id) references public.checklist_item (id, project_id),
  unique (id, project_id),
  check (media_path like project_id::text || '/' || id::text || '/%'),
  check (original_path is null or original_path like project_id::text || '/' || id::text || '/%')
);
create index evidence_stage_idx on public.evidence (stage_id);

-- Great-circle distance in metres.
create function public.distance_m(lat1 float8, lng1 float8, lat2 float8, lng2 float8) returns float8
language sql immutable set search_path = '' as $$
  select 2 * 6371000 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)))
$$;

create function public.set_evidence_distance() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select public.distance_m(p.site_lat, p.site_lng, new.lat, new.lng) into new.distance_m
  from public.project p where p.id = new.project_id;  -- null when the site is not pinned yet
  return new;
end $$;
create trigger evidence_set_distance before insert on public.evidence
  for each row execute function public.set_evidence_distance();

-- ---------- checklist fail needs a photo (DM5) ----------

alter table public.checklist_result
  add column evidence_id uuid,
  add foreign key (evidence_id, project_id) references public.evidence (id, project_id),
  add check (result <> 'fail' or evidence_id is not null);

-- ---------- submission ----------

create table public.submission (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  stage_id uuid not null,
  submitted_by uuid not null default auth.uid() references public.profile (id),
  evidence_ids uuid[] not null check (cardinality(evidence_ids) > 0),
  note text,
  created_at timestamptz not null default now(),
  foreign key (stage_id, project_id) references public.stage (id, project_id),
  unique (id, project_id)
);
create index submission_stage_idx on public.submission (stage_id);

-- Submitting needs a stage in progress and evidence from that stage; it moves the stage to submitted.
create function public.handle_submission() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.evidence where id = any(new.evidence_ids) and stage_id = new.stage_id)
     <> cardinality(array(select distinct unnest(new.evidence_ids))) then
    raise exception 'all evidence must belong to this stage' using errcode = '23514';
  end if;
  update public.stage set status = 'submitted' where id = new.stage_id and status = 'in_progress';
  if not found then
    raise exception 'stage must be in progress to submit' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger submission_handle before insert on public.submission
  for each row execute function public.handle_submission();

-- ---------- decision ----------

create table public.decision (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  submission_id uuid not null unique,  -- one decision per submission
  decided_by uuid not null default auth.uid() references public.profile (id),
  outcome text not null check (outcome in ('approved', 'rejected')),
  reason text,
  evidence_id uuid,  -- optional photo the rejection points at (D9)
  created_at timestamptz not null default now(),
  foreign key (submission_id, project_id) references public.submission (id, project_id),
  foreign key (evidence_id, project_id) references public.evidence (id, project_id),
  check (outcome <> 'rejected' or coalesce(length(trim(reason)), 0) > 0)
);

-- A stage is 'submitted' only while its one undecided submission waits (a new submission needs
-- in_progress, i.e. the last one was rejected), and each submission is decided once (unique),
-- so checking the stage status is enough. Approve is final (DM2).
create function public.handle_decision() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_stage uuid;
begin
  select stage_id into v_stage from public.submission where id = new.submission_id;
  update public.stage
    set status = case new.outcome when 'approved' then 'approved' else 'in_progress' end
    where id = v_stage and status = 'submitted';
  if not found then
    raise exception 'stage is not awaiting a decision' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger decision_handle before insert on public.decision
  for each row execute function public.handle_decision();

-- ---------- row-level security ----------

alter table public.evidence enable row level security;
alter table public.submission enable row level security;
alter table public.decision enable row level security;

revoke all on public.evidence, public.submission, public.decision from anon, authenticated;
grant select on public.evidence, public.submission, public.decision to authenticated;
-- Column lists leave out created_at and distance_m so clients cannot forge server values.
grant insert (id, project_id, stage_id, author_id, kind, media_path, original_path, lat, lng, accuracy_m,
              captured_at, checklist_item_id, note) on public.evidence to authenticated;
grant insert (id, project_id, stage_id, submitted_by, evidence_ids, note) on public.submission to authenticated;
grant insert (id, project_id, submission_id, decided_by, outcome, reason, evidence_id) on public.decision to authenticated;
-- Same fix for checklist results from migration 2.
revoke insert on public.checklist_result from authenticated;
grant insert (id, project_id, checklist_item_id, result, note, recorded_by, evidence_id)
  on public.checklist_result to authenticated;

create policy evidence_select on public.evidence for select to authenticated using (public.is_member(project_id));
create policy evidence_insert on public.evidence for insert to authenticated
  with check (public.role_in(project_id) in ('owner', 'contractor', 'surveyor') and author_id = auth.uid());

create policy submission_select on public.submission for select to authenticated using (public.is_member(project_id));
create policy submission_insert on public.submission for insert to authenticated
  with check (public.role_in(project_id) = 'contractor' and submitted_by = auth.uid());

create policy decision_select on public.decision for select to authenticated using (public.is_member(project_id));
create policy decision_insert on public.decision for insert to authenticated
  with check (public.role_in(project_id) = 'owner' and decided_by = auth.uid());

-- ---------- evidence storage bucket ----------
-- Private; path starts with the project id. Upload once, never overwrite or delete (append-only).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('evidence', 'evidence', false, 50 * 1024 * 1024,
        array['image/jpeg', 'image/png', 'image/heic', 'image/webp', 'video/mp4', 'video/quicktime']);

-- Non-uuid folder names return null instead of erroring, so the policy just denies.
create function public.path_project(p_name text) returns uuid
language sql immutable set search_path = '' as $$
  select case when split_part(p_name, '/', 1) ~ '^[0-9a-f-]{36}$' then split_part(p_name, '/', 1)::uuid end
$$;

create policy evidence_files_select on storage.objects for select to authenticated
  using (bucket_id = 'evidence' and public.is_member(public.path_project(name)));
create policy evidence_files_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'evidence'
              and public.role_in(public.path_project(name)) in ('owner', 'contractor', 'surveyor'));
