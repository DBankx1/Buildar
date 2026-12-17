-- Migration 16: read access that scales to 10k+ projects (DM42). Same rules, cheaper form.
-- A policy like is_member(project_id) runs its helper once per row scanned: the Updates tab checked a million rows to
-- show 50 (52 s at 10k projects). `project_id in (select my_projects())` works out the person's projects once per query.

-- ---------- helpers: the person's projects, worked out once per query ----------

create function public.my_projects() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select project_id from public.membership where user_id = auth.uid() and ended_at is null
$$;

-- Same rule as can_see_money(): owner and contractor always, others when granted (DM10).
create function public.my_money_projects() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select project_id from public.membership
  where user_id = auth.uid() and ended_at is null and (role in ('owner', 'contractor') or can_see_money)
$$;

revoke execute on function public.my_projects(), public.my_money_projects() from public, anon;
grant execute on function public.my_projects(), public.my_money_projects() to authenticated;

-- ---------- indexes for the lookups the app and its policies make ----------

create index membership_user on public.membership (user_id) where ended_at is null;  -- my_projects(), team, invites
create index stage_project on public.stage (project_id, position);
create index checklist_item_stage on public.checklist_item (stage_id, position);       -- review sheet
create index checklist_result_item on public.checklist_result (checklist_item_id);
create index evidence_project on public.evidence (project_id, created_at desc);        -- latest photos
create index budget_note_project on public.budget_note (project_id, created_at);       -- budget screen
create index document_file_path on public.document (file_path);                       -- storage read policy, every open
create index invite_project on public.invite (project_id);
create index invite_live_phone on public.invite (phone) where accepted_at is null and cancelled_at is null;  -- every sign-up

-- ---------- read policies: same rules, list form ----------

alter policy project_select on public.project
  using (id in (select public.my_projects()) or (created_by = (select auth.uid()) and created_at = now()));
alter policy membership_select on public.membership using (project_id in (select public.my_projects()));
alter policy profile_select on public.profile using (
  id = (select auth.uid()) or exists (
    select 1 from public.membership m
    where m.user_id = profile.id and m.ended_at is null and m.project_id in (select public.my_projects())
  )
);
alter policy project_organization_select on public.project_organization
  using (project_id in (select public.my_projects()) or public.org_role(organization_id) in ('owner', 'admin'));

alter policy stage_select on public.stage using (project_id in (select public.my_projects()));
alter policy checklist_item_select on public.checklist_item using (project_id in (select public.my_projects()));
alter policy checklist_result_select on public.checklist_result using (project_id in (select public.my_projects()));
alter policy evidence_select on public.evidence using (project_id in (select public.my_projects()));
alter policy submission_select on public.submission using (project_id in (select public.my_projects()));
alter policy decision_select on public.decision using (project_id in (select public.my_projects()));
alter policy issue_select on public.issue using (project_id in (select public.my_projects()));
alter policy issue_update_select on public.issue_update using (project_id in (select public.my_projects()));

alter policy stage_budget_select on public.stage_budget using (project_id in (select public.my_money_projects()));
alter policy budget_note_select on public.budget_note using (project_id in (select public.my_money_projects()));
alter policy budget_alert_select on public.budget_alert using (project_id in (select public.my_money_projects()));
alter policy expense_select on public.expense using (project_id in (select public.my_money_projects()));
alter policy payment_select on public.payment using (project_id in (select public.my_money_projects()));

-- The list narrows first; the per-row checks then run only on the person's own projects.
alter policy activity_event_select on public.activity_event using (
  project_id in (select public.my_projects())
  and (not is_money or project_id in (select public.my_money_projects()))
  and (for_user is null or for_user = (select auth.uid()) or public.role_in(project_id) = 'owner')
  and (type not in ('document_added', 'document_reviewed') or public.can_see_document(project_id, payload ->> 'type'))
);

-- ---------- the unread badge: only the person's projects, so it never counts the whole table ----------

create or replace function public.unread_updates() returns integer
language sql stable security invoker set search_path = '' as $$
  select count(distinct case when e.type = 'evidence_posted'
    then concat_ws(':', e.project_id, e.actor_id, e.payload ->> 'stage_id') else e.id::text end)::int
  from public.activity_event e
  where e.project_id in (select public.my_projects())
    and e.actor_id is distinct from auth.uid()
    and e.created_at > coalesce((select read_at from public.updates_read where user_id = auth.uid()), '-infinity');
$$;
