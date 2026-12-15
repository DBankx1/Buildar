-- Migration 4: issues. See docs/DATA_MODEL.md (DM5, DM6).
-- An issue's status only changes through an append-only issue_update row, which is also its history.

create table public.issue (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  stage_id uuid not null,
  raised_by uuid not null default auth.uid() references public.profile (id),
  title text not null check (length(trim(title)) > 0),
  description text,
  status text not null default 'open' check (status in ('open', 'resolved', 'closed')),
  checklist_result_id uuid unique references public.checklist_result (id),  -- set when raised automatically by a failed check
  created_at timestamptz not null default now(),
  foreign key (stage_id, project_id) references public.stage (id, project_id),
  unique (id, project_id)
);
create index issue_stage_idx on public.issue (stage_id);

create table public.issue_update (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  issue_id uuid not null,
  action text not null check (action in ('resolve', 'close', 'reopen')),
  note text,
  evidence_id uuid,
  author_id uuid not null default auth.uid() references public.profile (id),
  created_at timestamptz not null default now(),
  foreign key (issue_id, project_id) references public.issue (id, project_id),
  foreign key (evidence_id, project_id) references public.evidence (id, project_id),
  check (action <> 'resolve' or evidence_id is not null),                         -- fixed, with proof
  check (action <> 'reopen' or coalesce(length(trim(note)), 0) > 0)               -- say why
);
create index issue_update_issue_idx on public.issue_update (issue_id);

-- DM6: contractor resolves an open issue; owner closes a resolved one or reopens it.
create function public.handle_issue_update() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_status text; v_role text := public.role_in(new.project_id); v_next text;
begin
  select status into v_status from public.issue where id = new.issue_id for update;
  v_next := case
    when new.action = 'resolve' and v_role = 'contractor' and v_status = 'open' then 'resolved'
    when new.action = 'close' and v_role = 'owner' and v_status = 'resolved' then 'closed'
    when new.action = 'reopen' and v_role = 'owner' and v_status in ('resolved', 'closed') then 'open'
  end;
  if v_next is null then
    raise exception 'cannot % an issue that is % as %', new.action, v_status, coalesce(v_role, 'non-member')
      using errcode = '42501';
  end if;
  update public.issue set status = v_next where id = new.issue_id;
  return new;
end $$;
create trigger issue_update_handle before insert on public.issue_update
  for each row execute function public.handle_issue_update();

-- DM5: a failed check opens an issue automatically.
create function public.raise_issue_from_check() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.issue (project_id, stage_id, raised_by, title, description, checklist_result_id)
  select new.project_id, ci.stage_id, new.recorded_by, ci.label, new.note, new.id
  from public.checklist_item ci where ci.id = new.checklist_item_id;
  return new;
end $$;
create trigger checklist_result_raise_issue after insert on public.checklist_result
  for each row when (new.result = 'fail') execute function public.raise_issue_from_check();

-- ---------- row-level security ----------

alter table public.issue enable row level security;
alter table public.issue_update enable row level security;

revoke all on public.issue, public.issue_update from anon, authenticated;
grant select on public.issue, public.issue_update to authenticated;
-- No status, checklist_result_id or created_at: those are server-set.
grant insert (id, project_id, stage_id, raised_by, title, description) on public.issue to authenticated;
grant insert (id, project_id, issue_id, action, note, evidence_id, author_id) on public.issue_update to authenticated;

create policy issue_select on public.issue for select to authenticated using (public.is_member(project_id));
create policy issue_insert on public.issue for insert to authenticated
  with check (public.role_in(project_id) in ('owner', 'contractor', 'surveyor') and raised_by = auth.uid());

create policy issue_update_select on public.issue_update for select to authenticated using (public.is_member(project_id));
create policy issue_update_insert on public.issue_update for insert to authenticated
  with check (public.is_member(project_id) and author_id = auth.uid());  -- per-action roles checked by the trigger
