-- Migration 5: stage budgets, expenses, payments, budget alerts.
-- See docs/DATA_MODEL.md (DM7, DM8, DM9, DM10, DM20, DM23) and PRODUCT D34.
-- Everything here is visible only to members who can see money (DM10).
-- Expenses and payments are append-only; a mistake is fixed with one reversal row (DM8).

-- ---------- budgets (the plan; owner edits) ----------

create table public.stage_budget (
  stage_id uuid primary key,
  project_id uuid not null,
  amount_kobo bigint not null check (amount_kobo >= 0),
  foreign key (stage_id, project_id) references public.stage (id, project_id) on delete cascade
);

-- ---------- expenses (contractor spend on a stage) ----------

create table public.expense (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  stage_id uuid not null,
  amount_kobo bigint not null,
  category text not null
    check (category in ('materials', 'labour', 'equipment', 'transport', 'professional_fees', 'other')),
  description text,
  receipt_evidence_id uuid,
  reverses_id uuid unique,  -- one reversal per expense
  reason text,              -- why it was reversed
  recorded_by uuid not null default auth.uid() references public.profile (id),
  created_at timestamptz not null default now(),
  foreign key (stage_id, project_id) references public.stage (id, project_id),
  foreign key (receipt_evidence_id, project_id) references public.evidence (id, project_id),
  foreign key (reverses_id) references public.expense (id),
  check ((reverses_id is null and amount_kobo > 0)
      or (reverses_id is not null and amount_kobo < 0 and coalesce(length(trim(reason)), 0) > 0))
);
create index expense_stage_idx on public.expense (stage_id);

-- ---------- payments (owner -> contractor, confirmed or disputed by the contractor) ----------

create table public.payment (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.project (id),
  stage_id uuid,  -- optional: which stage the money was for
  amount_kobo bigint not null,
  paid_to uuid not null references public.profile (id),
  note text,
  reverses_id uuid unique,
  reason text,
  recorded_by uuid not null default auth.uid() references public.profile (id),
  contractor_status text not null default 'pending' check (contractor_status in ('pending', 'confirmed', 'disputed')),
  dispute_reason text,
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (stage_id, project_id) references public.stage (id, project_id),
  foreign key (reverses_id) references public.payment (id),
  check ((reverses_id is null and amount_kobo > 0)
      or (reverses_id is not null and amount_kobo < 0 and coalesce(length(trim(reason)), 0) > 0)),
  check (contractor_status <> 'disputed' or coalesce(length(trim(dispute_reason)), 0) > 0)
);
create index payment_project_idx on public.payment (project_id);

-- ---------- budget alerts (written by the server; notifications in migration 7) ----------

create table public.budget_alert (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.project (id),
  stage_id uuid references public.stage (id),  -- null = whole project
  threshold int not null check (threshold in (80, 100)),
  spent_kobo bigint not null,
  budget_kobo bigint not null,
  created_at timestamptz not null default now(),
  -- shortcut: each threshold fires once per stage; raising a budget does not re-arm it. Revisit if owners ask.
  unique nulls not distinct (project_id, stage_id, threshold)
);

-- ---------- triggers ----------

-- Reversal rows copy the original and negate its amount, so clients cannot get the maths wrong.
create function public.prepare_expense() returns trigger
language plpgsql security definer set search_path = '' as $$
declare o public.expense;
begin
  if new.reverses_id is not null then
    select * into o from public.expense where id = new.reverses_id and project_id = new.project_id;
    if o.id is null or o.reverses_id is not null then
      raise exception 'can only reverse an original expense in this project' using errcode = '23514';
    end if;
    new.amount_kobo := -o.amount_kobo; new.stage_id := o.stage_id; new.category := o.category;
  end if;
  return new;
end $$;
create trigger expense_prepare before insert on public.expense
  for each row execute function public.prepare_expense();

create function public.prepare_payment() returns trigger
language plpgsql security definer set search_path = '' as $$
declare o public.payment;
begin
  if new.reverses_id is not null then
    select * into o from public.payment where id = new.reverses_id and project_id = new.project_id;
    if o.id is null or o.reverses_id is not null then
      raise exception 'can only reverse an original payment in this project' using errcode = '23514';
    end if;
    new.amount_kobo := -o.amount_kobo; new.stage_id := o.stage_id; new.paid_to := o.paid_to;
  elsif not exists (select 1 from public.membership
                    where project_id = new.project_id and user_id = new.paid_to and role = 'contractor') then
    raise exception 'payments go to a contractor on this project' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger payment_prepare before insert on public.payment
  for each row execute function public.prepare_payment();

-- The paid contractor answers once: confirmed, or disputed with a reason (D34).
create function public.check_payment_response() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.contractor_status <> 'pending' or new.contractor_status not in ('confirmed', 'disputed') then
    raise exception 'a payment can only be confirmed or disputed once' using errcode = '23514';
  end if;
  new.responded_at := now();
  return new;
end $$;
create trigger payment_response before update on public.payment
  for each row execute function public.check_payment_response();

-- DM9: alert at 80% and 100% of a stage budget, and at 80% of the whole project's budget.
create function public.check_budget_alerts() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_budget bigint; v_spent bigint; t int;
begin
  select amount_kobo into v_budget from public.stage_budget where stage_id = new.stage_id;
  select sum(amount_kobo) into v_spent from public.expense where stage_id = new.stage_id;
  foreach t in array array[80, 100] loop
    if v_budget > 0 and v_spent * 100 >= v_budget * t then
      insert into public.budget_alert (project_id, stage_id, threshold, spent_kobo, budget_kobo)
      values (new.project_id, new.stage_id, t, v_spent, v_budget) on conflict do nothing;
    end if;
  end loop;

  select sum(amount_kobo) into v_budget from public.stage_budget where project_id = new.project_id;
  select sum(amount_kobo) into v_spent from public.expense where project_id = new.project_id;
  if v_budget > 0 and v_spent * 100 >= v_budget * 80 then
    insert into public.budget_alert (project_id, stage_id, threshold, spent_kobo, budget_kobo)
    values (new.project_id, null, 80, v_spent, v_budget) on conflict do nothing;
  end if;
  return new;
end $$;
create trigger expense_budget_alerts after insert on public.expense
  for each row when (new.reverses_id is null) execute function public.check_budget_alerts();

-- ---------- row-level security ----------

alter table public.stage_budget enable row level security;
alter table public.expense enable row level security;
alter table public.payment enable row level security;
alter table public.budget_alert enable row level security;

revoke all on public.stage_budget, public.expense, public.payment, public.budget_alert from anon, authenticated;
grant select on public.stage_budget, public.expense, public.payment, public.budget_alert to authenticated;
grant insert, update (amount_kobo) on public.stage_budget to authenticated;
grant insert (id, project_id, stage_id, amount_kobo, category, description, receipt_evidence_id, reverses_id, reason, recorded_by)
  on public.expense to authenticated;
grant insert (id, project_id, stage_id, amount_kobo, paid_to, note, reverses_id, reason, recorded_by)
  on public.payment to authenticated;
grant update (contractor_status, dispute_reason) on public.payment to authenticated;

create policy stage_budget_select on public.stage_budget for select to authenticated using (public.can_see_money(project_id));
create policy stage_budget_insert on public.stage_budget for insert to authenticated with check (public.role_in(project_id) = 'owner');
create policy stage_budget_update on public.stage_budget for update to authenticated using (public.role_in(project_id) = 'owner');

create policy expense_select on public.expense for select to authenticated using (public.can_see_money(project_id));
create policy expense_insert on public.expense for insert to authenticated
  with check (public.role_in(project_id) = 'contractor' and recorded_by = auth.uid());

create policy payment_select on public.payment for select to authenticated using (public.can_see_money(project_id));
create policy payment_insert on public.payment for insert to authenticated
  with check (public.role_in(project_id) = 'owner' and recorded_by = auth.uid());
create policy payment_respond on public.payment for update to authenticated
  using (paid_to = auth.uid() and public.role_in(project_id) = 'contractor');

create policy budget_alert_select on public.budget_alert for select to authenticated using (public.can_see_money(project_id));
