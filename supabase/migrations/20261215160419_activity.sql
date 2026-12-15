-- Migration 7: activity events for the feed, notifications and audit trail (DM12).
-- One shared trigger writes an event per important change. The payload is the row that caused it,
-- so an event is exactly as visible as its source table: money events need money access (DM10).

create table public.activity_event (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.project (id),
  actor_id uuid references public.profile (id),  -- who caused it (auth.uid() at the time)
  type text not null,
  subject_id uuid not null,                      -- id of the row in payload
  payload jsonb not null,
  is_money boolean not null default false,
  created_at timestamptz not null default now()
);
create index activity_event_project_idx on public.activity_event (project_id, created_at desc);

-- TG_ARGV[0] = event type, TG_ARGV[1] = 'money' for money events.
create function public.log_activity() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.activity_event (project_id, actor_id, type, subject_id, payload, is_money)
  values (new.project_id, auth.uid(), tg_argv[0], new.id, to_jsonb(new), coalesce(tg_argv[1] = 'money', false));
  return null;
end $$;

-- People
create trigger activity_member_joined after insert on public.membership
  for each row execute function public.log_activity('member_joined');
create trigger activity_member_left after update of ended_at on public.membership
  for each row when (old.ended_at is null and new.ended_at is not null)
  execute function public.log_activity('member_left');

-- Stages: started, submitted, decided (payload.outcome = approved/rejected)
create trigger activity_stage_started after update of status on public.stage
  for each row when (old.status = 'not_started' and new.status = 'in_progress')
  execute function public.log_activity('stage_started');
create trigger activity_stage_submitted after insert on public.submission
  for each row execute function public.log_activity('stage_submitted');
create trigger activity_stage_decided after insert on public.decision
  for each row execute function public.log_activity('stage_decided');

-- Evidence (payload.distance_m lets the app flag off-site photos, D26)
create trigger activity_evidence_posted after insert on public.evidence
  for each row execute function public.log_activity('evidence_posted');

-- Issues (issue_updated: payload.action = resolve/close/reopen)
create trigger activity_issue_opened after insert on public.issue
  for each row execute function public.log_activity('issue_opened');
create trigger activity_issue_updated after insert on public.issue_update
  for each row execute function public.log_activity('issue_updated');

-- Money (payment_answered: payload.contractor_status = confirmed/disputed)
create trigger activity_expense_recorded after insert on public.expense
  for each row execute function public.log_activity('expense_recorded', 'money');
create trigger activity_payment_recorded after insert on public.payment
  for each row execute function public.log_activity('payment_recorded', 'money');
create trigger activity_payment_answered after update of contractor_status on public.payment
  for each row when (old.contractor_status = 'pending' and new.contractor_status <> 'pending')
  execute function public.log_activity('payment_answered', 'money');
create trigger activity_budget_alert after insert on public.budget_alert
  for each row execute function public.log_activity('budget_alert', 'money');

-- ---------- row-level security: read-only for members, written only by triggers ----------

alter table public.activity_event enable row level security;
revoke all on public.activity_event from anon, authenticated;
grant select on public.activity_event to authenticated;

create policy activity_event_select on public.activity_event for select to authenticated
  using (public.is_member(project_id) and (not is_money or public.can_see_money(project_id)));
