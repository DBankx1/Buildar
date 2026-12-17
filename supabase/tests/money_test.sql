-- Money (migration 5: DM7-DM10, D34). Run: supabase test db
-- Amounts are kobo: NGN 1,000,000 = 100000000.
begin;
create extension if not exists pgtap with schema extensions;
select plan(23);

-- owner (1), contractor (2), surveyor (3), viewer (4)
insert into auth.users (id, phone) values
  ('00000000-0000-0000-0000-000000000001', '2348000000001'),
  ('00000000-0000-0000-0000-000000000002', '2348000000002'),
  ('00000000-0000-0000-0000-000000000003', '2348000000003'),
  ('00000000-0000-0000-0000-000000000004', '2348000000004');

-- ================= owner sets budgets =================
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
insert into project (id, name) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Lekki duplex');
-- The owner's part of setup is done (migration 10), so a contractor can be invited.
reset role;
update project set budget_approved_at = now() where id = 'aaaaaaaa-0000-0000-0000-000000000001';
insert into document (id, project_id, type, file_path)
  select i, 'aaaaaaaa-0000-0000-0000-000000000001', t, 'aaaaaaaa-0000-0000-0000-000000000001/' || i || '/f.pdf'
  from (select gen_random_uuid() as i, t from unnest(array['deed_of_assignment', 'survey_plan',
    'architectural_drawings', 'structural_drawings', 'building_approval']) as t) x;
set local role authenticated;
insert into invite (project_id, phone, role) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000002', 'contractor'),
  ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000003', 'surveyor'),
  ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000004', 'viewer');

reset role;
insert into stage_budget (stage_id, project_id, amount_kobo)
  select id, project_id, 100000000 from stage where name = 'Foundation' and project_id = 'aaaaaaaa-0000-0000-0000-000000000001';  -- NGN 1m
set local role authenticated;
-- Budgets move only through the agreement functions (migration 14).
select throws_ok($$ update stage_budget set amount_kobo = 1 $$, '42501', null, 'owner cannot change a budget alone');

select throws_ok($$ insert into payment (project_id, amount_kobo, paid_to)
  values ('aaaaaaaa-0000-0000-0000-000000000001', 50000000, '00000000-0000-0000-0000-000000000004') $$,
  '23514', null, 'cannot pay someone who is not the contractor');

insert into payment (id, project_id, amount_kobo, paid_to) values
  ('99999999-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 150000000, '00000000-0000-0000-0000-000000000002'),
  ('99999999-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 20000000, '00000000-0000-0000-0000-000000000002');
select is((select contractor_status from payment where id = '99999999-0000-0000-0000-000000000001'), 'pending',
  'owner records a payment, awaiting the contractor');

select throws_ok($$ insert into expense (project_id, stage_id, amount_kobo, category)
  select project_id, id, 100, 'materials' from stage where name = 'Foundation' $$, '42501', null, 'owner does not record expenses');
reset role;

-- ================= contractor =================
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000002"}', true);
set local role authenticated;
select throws_ok($$ update stage_budget set amount_kobo = 1 $$, '42501', null, 'contractor cannot change budgets');

select throws_ok($$ insert into expense (project_id, stage_id, amount_kobo, category)
  select project_id, id, 100, 'snacks' from stage where name = 'Foundation' $$, '23514', null, 'category must be one of the fixed list');
select throws_ok($$ insert into expense (project_id, stage_id, amount_kobo, category)
  select project_id, id, 0, 'materials' from stage where name = 'Foundation' $$, '23514', null, 'amount must be positive');

insert into expense (id, project_id, stage_id, amount_kobo, category, description)
select '77777777-0000-0000-0000-000000000001', project_id, id, 80000000, 'materials', '400 bags of cement'
from stage where name = 'Foundation';
select is((select count(*)::int from budget_alert where stage_id is not null), 1, '80% of stage budget raises an alert');
select is((select count(*)::int from budget_alert where stage_id is null), 1, '80% of project budget raises an alert');

insert into expense (project_id, stage_id, amount_kobo, category)
select project_id, id, 25000000, 'labour' from stage where name = 'Foundation';
select is((select threshold from budget_alert where stage_id is not null order by threshold desc limit 1), 100,
  'going over budget raises the 100% alert');
select is((select count(*)::int from budget_alert), 3, 'each threshold fires once');

-- reversals
select throws_ok($$ insert into expense (project_id, stage_id, amount_kobo, category, reverses_id)
  select project_id, id, 1, 'other', '77777777-0000-0000-0000-000000000001' from stage where name = 'Foundation' $$,
  '23514', null, 'a reversal needs a reason');
insert into expense (id, project_id, stage_id, amount_kobo, category, reverses_id, reason)
select '77777777-0000-0000-0000-000000000002', project_id, id, 1, 'other', '77777777-0000-0000-0000-000000000001',
       'Entered 400 bags, should be 40'
from stage where name = 'Foundation';
select is((select amount_kobo from expense where id = '77777777-0000-0000-0000-000000000002'), -80000000::bigint,
  'reversal negates the original amount, whatever the client sent');
select throws_ok($$ insert into expense (project_id, stage_id, amount_kobo, category, reverses_id, reason)
  select project_id, id, 1, 'other', '77777777-0000-0000-0000-000000000001', 'again' from stage where name = 'Foundation' $$,
  '23505', null, 'an expense can only be reversed once');
select throws_ok($$ insert into expense (project_id, stage_id, amount_kobo, category, reverses_id, reason)
  select project_id, id, 1, 'other', '77777777-0000-0000-0000-000000000002', 'undo' from stage where name = 'Foundation' $$,
  '23514', null, 'a reversal cannot be reversed');
select throws_ok($$ update expense set amount_kobo = 1 $$, '42501', null, 'expenses are append-only');

-- payment responses
update payment set contractor_status = 'confirmed' where id = '99999999-0000-0000-0000-000000000001';
select is((select contractor_status from payment where id = '99999999-0000-0000-0000-000000000001'), 'confirmed',
  'contractor confirms a payment');
select throws_ok($$ update payment set contractor_status = 'disputed', dispute_reason = 'changed mind'
  where id = '99999999-0000-0000-0000-000000000001' $$, '23514', null, 'a payment is answered only once');
select throws_ok($$ update payment set contractor_status = 'disputed' where id = '99999999-0000-0000-0000-000000000002' $$,
  '23514', null, 'a dispute needs a reason');
select throws_ok($$ update payment set amount_kobo = 1 $$, '42501', null, 'contractor cannot change the amount');
reset role;

-- ================= surveyor / viewer =================
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000003"}', true);
set local role authenticated;
update payment set contractor_status = 'confirmed' where id = '99999999-0000-0000-0000-000000000002';
reset role;
select is((select contractor_status from payment where id = '99999999-0000-0000-0000-000000000002'), 'pending',
  'only the paid contractor can answer a payment');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000004"}', true);
set local role authenticated;
select is((select count(*)::int from stage_budget) + (select count(*)::int from expense)
        + (select count(*)::int from payment) + (select count(*)::int from budget_alert), 0,
  'viewer sees no money by default');
reset role;

update membership set can_see_money = true where user_id = '00000000-0000-0000-0000-000000000004';
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000004"}', true);
set local role authenticated;
select is((select count(*)::int from payment), 2, 'viewer sees money once granted');
reset role;

select * from finish();
rollback;
