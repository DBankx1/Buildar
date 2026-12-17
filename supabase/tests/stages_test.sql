-- Stages, checklists and the default template (migration 2: DM2, DM5). Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

-- owner (1), contractor (2), surveyor (3), viewer (4), outsider (5)
insert into auth.users (id, phone) values
  ('00000000-0000-0000-0000-000000000001', '2348000000001'),
  ('00000000-0000-0000-0000-000000000002', '2348000000002'),
  ('00000000-0000-0000-0000-000000000003', '2348000000003'),
  ('00000000-0000-0000-0000-000000000004', '2348000000004'),
  ('00000000-0000-0000-0000-000000000005', '2348000000005');

-- ---- owner creates a project and invites the team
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

select is((select count(*)::int from stage), 12, 'new project gets the 12 default stages');
select is((select count(*)::int from checklist_item where stage_id = (select id from stage where name = 'Foundation')), 5,
  'stages get their checklist items');

insert into stage (project_id, name, position) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Fence and gate', 13);
update stage set name = 'Decking' where name = 'Decking / slab';
select is((select count(*)::int from stage where name in ('Fence and gate', 'Decking')), 2, 'owner adds and renames stages');

delete from stage where name = 'Fence and gate';
select is((select count(*)::int from stage), 12, 'owner removes a stage that has not started');

select throws_ok($$ update stage set status = 'approved' $$, '42501', null, 'status cannot be written directly');
reset role;

-- ---- contractor
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000002"}', true);
set local role authenticated;
select throws_ok($$ insert into stage (project_id, name, position)
  values ('aaaaaaaa-0000-0000-0000-000000000001', 'Extra', 14) $$, '42501', null, 'contractor cannot add stages');

select lives_ok($$ select start_stage((select id from stage where name = 'Site clearing')) $$, 'contractor starts a stage');
select is((select status from stage where name = 'Site clearing'), 'in_progress', 'stage is now in progress');
select throws_ok($$ select start_stage((select id from stage where name = 'Site clearing')) $$, '42501', null,
  'cannot start a stage twice');

insert into checklist_result (project_id, checklist_item_id, result)
  select project_id, id, 'pass' from checklist_item where label = 'Site cleared of vegetation and debris';
select is((select count(*)::int from checklist_result), 1, 'contractor records a checklist result');

select throws_ok($$ insert into checklist_result (project_id, checklist_item_id, result)
  select project_id, id, 'fail' from checklist_item where label = 'Boundary beacons located and intact' $$,
  '23514', null, 'a fail needs a note');

select throws_ok($$ update checklist_result set result = 'fail' $$, '42501', null, 'checklist results are append-only');
reset role;

-- ---- surveyor records a result (fail-with-photo is covered in evidence_test.sql)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000003"}', true);
set local role authenticated;
select lives_ok($$ insert into checklist_result (project_id, checklist_item_id, result, note)
  select project_id, id, 'na', 'No beacons on this plot' from checklist_item where label = 'Boundary beacons located and intact' $$,
  'surveyor records a result');
reset role;

-- ---- viewer
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000004"}', true);
set local role authenticated;
select throws_ok($$ insert into checklist_result (project_id, checklist_item_id, result)
  select project_id, id, 'pass' from checklist_item limit 1 $$, '42501', null, 'viewer cannot record results');
select throws_ok($$ select start_stage((select id from stage where name = 'Setting out')) $$, '42501', null,
  'viewer cannot start a stage');
reset role;

-- ---- outsider
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000005"}', true);
set local role authenticated;
select is((select count(*)::int from stage) + (select count(*)::int from checklist_item), 0, 'outsider sees no stages or checklists');
reset role;

-- ---- server-side status machine
select throws_ok($$ update stage set status = 'approved' where name = 'Site clearing' $$, '23514', null,
  'in_progress cannot jump to approved');

select * from finish();
rollback;
