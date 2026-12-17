-- Migration 14: the budget is an agreement between the owner and the contractor (PRODUCT D42, DM40).
-- The owner proposes an amount per stage (approve_budget, unchanged name). Each stage then has an amount on the table,
-- offered by one of them; it is agreed when the other says yes. When every stage is agreed both hold to agree the whole
-- budget. Afterwards either can suggest a change to a stage: the agreed amount (amount_kobo) stays until the other agrees.

alter table public.stage_budget
  add column offer_kobo bigint check (offer_kobo >= 0),          -- the amount on the table
  add column offer_by uuid references public.profile (id),       -- who put it there; the other one agrees it
  add column agreed_at timestamptz,                              -- null while a different amount is on the table
  add column question_by uuid references public.profile (id);    -- an open question, waiting on the other one

alter table public.project
  add column budget_owner_agreed_at timestamptz,
  add column budget_contractor_agreed_at timestamptz,
  add column budget_agreed_at timestamptz;                       -- both held to agree: setup's budget step is done

-- What was said about each stage's amount, oldest first.
create table public.budget_note (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.project (id),
  stage_id uuid not null references public.stage (id),
  author_id uuid not null default auth.uid() references public.profile (id),
  kind text not null check (kind in ('proposed', 'suggested', 'agreed', 'asked', 'answered')),
  amount_kobo bigint check (amount_kobo >= 0),
  body text check (char_length(body) <= 1000),
  created_at timestamptz not null default now()
);
create index budget_note_stage on public.budget_note (stage_id, created_at);
alter table public.budget_note enable row level security;
create policy budget_note_select on public.budget_note for select to authenticated using (public.can_see_money(project_id));
revoke all on public.budget_note from anon, authenticated;
grant select on public.budget_note to authenticated;

-- Amounts only move through the functions below, so neither person can change one alone.
drop policy stage_budget_insert on public.stage_budget;
drop policy stage_budget_update on public.stage_budget;
revoke insert, update on public.stage_budget from authenticated;

-- Existing budgets: building projects already agreed theirs; the rest are the owner's proposal.
update public.stage_budget b set offer_kobo = b.amount_kobo,
  offer_by = (select user_id from public.membership m where m.project_id = b.project_id and m.role = 'owner' order by m.created_at limit 1),
  agreed_at = (select p.drawings_approved_at from public.project p where p.id = b.project_id);
insert into public.budget_note (project_id, stage_id, author_id, kind, amount_kobo, created_at)
select b.project_id, b.stage_id, b.offer_by, 'proposed', b.amount_kobo, coalesce(p.budget_approved_at, now())
from public.stage_budget b join public.project p on p.id = b.project_id where b.offer_by is not null;
update public.project set budget_owner_agreed_at = drawings_approved_at, budget_contractor_agreed_at = drawings_approved_at,
  budget_agreed_at = drawings_approved_at where drawings_approved_at is not null;

-- Every note but the proposal is an update for the other person (DM12). Money, so only those who see money get it.
create trigger activity_budget_note after insert on public.budget_note
  for each row when (new.kind <> 'proposed') execute function public.log_activity('budget_note', 'money');

-- The owner's proposal: one amount in kobo per stage, in stage order. Same checks as migration 10.
create or replace function public.approve_budget(p_project uuid, p_amounts bigint[]) returns void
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
  insert into public.stage_budget (stage_id, project_id, amount_kobo, offer_kobo, offer_by)
  select s, p_project, a, a, auth.uid() from unnest(v_stages, p_amounts) as x (s, a)
  on conflict (stage_id) do update set amount_kobo = excluded.amount_kobo, offer_kobo = excluded.offer_kobo,
    offer_by = excluded.offer_by, agreed_at = null;
  insert into public.budget_note (project_id, stage_id, kind, amount_kobo)
  select p_project, s, 'proposed', a from unnest(v_stages, p_amounts) as x (s, a);
  update public.project set budget_approved_at = now() where id = p_project;
end $$;

-- The stage's budget row, locked, once the caller is shown to be the owner or the contractor.
create function public.budget_line_for(p_stage uuid) returns public.stage_budget
language plpgsql security definer set search_path = '' as $$
declare b public.stage_budget;
begin
  select * into b from public.stage_budget where stage_id = p_stage for update;
  if not found or public.role_in(b.project_id) is distinct from 'owner' and public.role_in(b.project_id) is distinct from 'contractor' then
    raise exception 'only the owner and the contractor agree the budget' using errcode = '42501';
  end if;
  return b;
end $$;
revoke execute on function public.budget_line_for(uuid) from public, anon, authenticated;

-- Say yes to the amount the other person put on the table.
create function public.agree_budget_stage(p_stage uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.stage_budget := public.budget_line_for(p_stage);
begin
  if b.agreed_at is not null then raise exception 'this stage is already agreed' using errcode = '23514'; end if;
  if b.offer_by = auth.uid() then raise exception 'the other person agrees your amount' using errcode = '23514'; end if;
  update public.stage_budget set agreed_at = now(), amount_kobo = offer_kobo, question_by = null where stage_id = p_stage;
  insert into public.budget_note (project_id, stage_id, kind, amount_kobo) values (b.project_id, p_stage, 'agreed', b.offer_kobo);
end $$;

-- Put another amount on the table, up or down, and say why. Before the budget is agreed this undoes any hold to agree it.
create function public.suggest_budget_amount(p_stage uuid, p_amount bigint, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  b public.stage_budget := public.budget_line_for(p_stage);
  v_reason text := nullif(btrim(p_reason), '');
  v_alone boolean := not exists (select 1 from public.membership where project_id = b.project_id and role = 'contractor' and ended_at is null);
begin
  if p_amount is null or p_amount <= 0 then raise exception 'enter an amount above zero' using errcode = '23514'; end if;
  if char_length(coalesce(v_reason, '')) < 8 and not v_alone then
    raise exception 'say why, in a few words' using errcode = '23514';
  end if;
  if char_length(v_reason) > 1000 then raise exception 'keep the reason under 1000 characters' using errcode = '23514'; end if;
  if b.agreed_at is null and b.offer_by is distinct from auth.uid() and p_amount = b.offer_kobo then
    raise exception 'that is already their amount: agree to it instead' using errcode = '23514';
  end if;
  if b.agreed_at is not null and p_amount = b.amount_kobo then
    raise exception 'that is the agreed amount' using errcode = '23514';
  end if;
  -- Alone, the owner is still shaping the proposal, so the agreed amount moves with it.
  update public.stage_budget set offer_kobo = p_amount, offer_by = auth.uid(), agreed_at = null,
    amount_kobo = case when v_alone and agreed_at is null then p_amount else amount_kobo end
  where stage_id = p_stage;
  update public.project set budget_owner_agreed_at = null, budget_contractor_agreed_at = null
  where id = b.project_id and budget_agreed_at is null;
  insert into public.budget_note (project_id, stage_id, kind, amount_kobo, body)
  values (b.project_id, p_stage, 'suggested', p_amount, v_reason);
end $$;

-- Ask about a stage, or answer the other person's open question.
create function public.ask_about_budget(p_stage uuid, p_text text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  b public.stage_budget := public.budget_line_for(p_stage);
  v_text text := nullif(btrim(p_text), '');
  v_answer boolean := b.question_by is not null and b.question_by <> auth.uid();
begin
  if v_text is null then raise exception 'write something first' using errcode = '23514'; end if;
  if char_length(v_text) > 1000 then raise exception 'keep it under 1000 characters' using errcode = '23514'; end if;
  update public.stage_budget set question_by = case when v_answer then null else auth.uid() end where stage_id = p_stage;
  insert into public.budget_note (project_id, stage_id, kind, body)
  values (b.project_id, p_stage, case when v_answer then 'answered' else 'asked' end, v_text);
end $$;

-- Hold to agree the whole budget, once every stage is agreed. When both have, setup's budget step is done.
create function public.agree_budget(p_project uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_role text := public.role_in(p_project); p public.project; v_total bigint;
begin
  if v_role is distinct from 'owner' and v_role is distinct from 'contractor' then
    raise exception 'only the owner and the contractor agree the budget' using errcode = '42501';
  end if;
  select * into p from public.project where id = p_project for update;
  if p.budget_agreed_at is not null then raise exception 'the budget is already agreed' using errcode = '23514'; end if;
  if not exists (select 1 from public.stage_budget where project_id = p_project)
     or exists (select 1 from public.stage_budget where project_id = p_project and agreed_at is null) then
    raise exception 'agree every stage first' using errcode = '23514';
  end if;
  update public.project set
    budget_owner_agreed_at = case when v_role = 'owner' then coalesce(budget_owner_agreed_at, now()) else budget_owner_agreed_at end,
    budget_contractor_agreed_at = case when v_role = 'contractor' then coalesce(budget_contractor_agreed_at, now()) else budget_contractor_agreed_at end
  where id = p_project returning * into p;
  if p.budget_owner_agreed_at is not null and p.budget_contractor_agreed_at is not null then
    update public.project set budget_agreed_at = now() where id = p_project;
  end if;
  select sum(amount_kobo) into v_total from public.stage_budget where project_id = p_project;
  insert into public.activity_event (project_id, actor_id, type, subject_id, payload, is_money)
  values (p_project, auth.uid(), 'budget_agreed', p_project,
    jsonb_build_object('both', p.budget_owner_agreed_at is not null and p.budget_contractor_agreed_at is not null, 'total_kobo', v_total), true);
end $$;

revoke execute on function public.agree_budget_stage(uuid), public.suggest_budget_amount(uuid, bigint, text),
  public.ask_about_budget(uuid, text), public.agree_budget(uuid) from public, anon;
grant execute on function public.agree_budget_stage(uuid), public.suggest_budget_amount(uuid, bigint, text),
  public.ask_about_budget(uuid, text), public.agree_budget(uuid) to authenticated;
