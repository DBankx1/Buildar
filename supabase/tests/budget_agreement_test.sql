-- The budget agreement (migration 14: D42, DM40). Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(23);

-- owner (1), contractor (2), viewer without money (3)
insert into auth.users (id, phone) values
  ('00000000-0000-0000-0000-000000000001', '2348000000001'),
  ('00000000-0000-0000-0000-000000000002', '2348000000002'),
  ('00000000-0000-0000-0000-000000000003', '2348000000003');

create function pg_temp.stage(p_position int) returns uuid language sql as $$
  select id from stage where project_id = 'aaaaaaaa-0000-0000-0000-000000000001' and position = p_position
$$;
grant execute on function pg_temp.stage(int) to authenticated;
create function pg_temp.line(p_position int) returns stage_budget language sql as $$
  select * from stage_budget where stage_id = pg_temp.stage(p_position)
$$;
grant execute on function pg_temp.line(int) to authenticated;
create function pg_temp.as_user(p int) returns void language sql as $$
  select set_config('request.jwt.claims', format('{"sub":"00000000-0000-0000-0000-00000000000%s"}', p), true)
$$;
grant execute on function pg_temp.as_user(int) to authenticated;

-- ---- the owner proposes, adds the papers and invites
select pg_temp.as_user(1);
set local role authenticated;
insert into project (id, name) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Lekki duplex');
select approve_budget('aaaaaaaa-0000-0000-0000-000000000001', (select array_agg(100000000::bigint) from stage));
select is((select count(*)::int from budget_note where kind = 'proposed'), 12, 'the proposal is the first note on every stage');
select is((select count(*)::int from stage_budget where agreed_at is null and offer_by = auth.uid()), 12, 'every stage waits on the other person');
select throws_ok($$ select agree_budget_stage(pg_temp.stage(1)) $$, '23514', null, 'the owner cannot agree their own amount');
select lives_ok($$ select suggest_budget_amount(pg_temp.stage(12), 150000000, null) $$, 'alone, the owner reshapes the proposal without a reason');
select is((pg_temp.line(12)).amount_kobo, 150000000::bigint, 'and the amount moves with it');
insert into document (id, project_id, type, file_path)
  select i, 'aaaaaaaa-0000-0000-0000-000000000001', t, 'aaaaaaaa-0000-0000-0000-000000000001/' || i || '/f.pdf'
  from (select gen_random_uuid() as i, t from unnest(array['c_of_o', 'survey_plan', 'architectural_drawings',
    'structural_drawings', 'building_approval']) as t) x;
insert into invite (project_id, phone, role) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000002', 'contractor'),
  ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000003', 'viewer');
select throws_ok($$ insert into budget_note (project_id, stage_id, kind) values ('aaaaaaaa-0000-0000-0000-000000000001', pg_temp.stage(1), 'agreed') $$,
  '42501', null, 'notes are written only by the agreement');
reset role;

-- ---- the contractor answers each stage
select pg_temp.as_user(2);
set local role authenticated;
select lives_ok($$ select agree_budget_stage(pg_temp.stage(1)) $$, 'the contractor agrees a stage with one tap');
select isnt((pg_temp.line(1)).agreed_at, null, 'that stage is agreed');
select throws_ok($$ select suggest_budget_amount(pg_temp.stage(2), 120000000, 'more') $$, '23514', null, 'a suggestion needs a reason');
select throws_ok($$ select suggest_budget_amount(pg_temp.stage(2), 100000000, 'the same amount again') $$, '23514', null,
  'the owner''s own amount is agreed, not suggested');
select lives_ok($$ select suggest_budget_amount(pg_temp.stage(2), 120000000, 'Block prices went up this month') $$, 'the contractor suggests more, with a reason');
select is((pg_temp.line(2)).amount_kobo, 100000000::bigint, 'the agreed amount waits for the owner');
select throws_ok($$ select agree_budget_stage(pg_temp.stage(2)) $$, '23514', null, 'the contractor cannot agree their own suggestion');
select ask_about_budget(pg_temp.stage(3), 'Is it 9-inch blocks all round?');
select is((pg_temp.line(3)).question_by, '00000000-0000-0000-0000-000000000002'::uuid, 'a question waits on the owner');
select throws_ok($$ select agree_budget('aaaaaaaa-0000-0000-0000-000000000001') $$, '23514', null, 'the whole budget waits for every stage');
reset role;

-- ---- the viewer sees none of it
select pg_temp.as_user(3);
set local role authenticated;
select is((select count(*)::int from budget_note) + (select count(*)::int from activity_event where type = 'budget_note'), 0,
  'a viewer without money sees no budget talk');
select throws_ok($$ select agree_budget_stage(pg_temp.stage(4)) $$, '42501', null, 'and cannot take part');
reset role;

-- ---- the owner answers, agrees, and both hold
select pg_temp.as_user(1);
set local role authenticated;
select is((select count(*)::int from activity_event where type = 'budget_note' and actor_id <> auth.uid()), 3, 'the owner hears of each agreement, suggestion and question');
select ask_about_budget(pg_temp.stage(3), '6-inch inside, 9-inch outside.');
select agree_budget_stage(pg_temp.stage(2));
select is(((pg_temp.line(2)).amount_kobo, (pg_temp.line(3)).question_by), (120000000::bigint, null::uuid), 'an answer closes the question; agreeing sets the amount');
reset role;
select pg_temp.as_user(2);
set local role authenticated;
select agree_budget_stage(pg_temp.stage(p)) from generate_series(3, 12) p;
select agree_budget('aaaaaaaa-0000-0000-0000-000000000001');
select is((select budget_agreed_at from project), null, 'one hold is not an agreement');
reset role;
select pg_temp.as_user(1);
set local role authenticated;
select agree_budget('aaaaaaaa-0000-0000-0000-000000000001');
select isnt((select budget_agreed_at from project), null, 'both holds agree the budget');

-- ---- later, a price moves
select suggest_budget_amount(pg_temp.stage(9), 130000000, 'Roofing sheets went up 18%');
select is(((pg_temp.line(9)).amount_kobo, (select budget_agreed_at is not null from project)), (100000000::bigint, true),
  'a change leaves the agreed amount and the agreement in force');
reset role;
select pg_temp.as_user(2);
set local role authenticated;
select agree_budget_stage(pg_temp.stage(9));
select is((pg_temp.line(9)).amount_kobo, 130000000::bigint, 'the change takes effect once the other agrees');
reset role;

select * from finish();
rollback;
