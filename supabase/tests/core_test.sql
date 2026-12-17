-- Access rules for migration 1 (DM4, DM10, DM11, DM18). Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

-- Users: owner, contractor (already signed up), outsider.
insert into auth.users (id, phone) values
  ('00000000-0000-0000-0000-000000000001', '2348000000001'),
  ('00000000-0000-0000-0000-000000000002', '2348000000002'),
  ('00000000-0000-0000-0000-000000000004', '2348000000004');
select is((select count(*)::int from profile where phone like '23480000000%'), 3, 'sign-up creates a profile');

-- ---- as owner
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;

insert into project (id, name) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Lekki duplex');
select is(role_in('aaaaaaaa-0000-0000-0000-000000000001'), 'owner', 'creator becomes owner');
select lives_ok($$ insert into project (name) values ('Abuja bungalow') returning id $$,
  'owner can read back a new project (insert ... returning, as supabase-js .select() does)');

-- The owner's part of setup is done (migration 10), so a contractor can be invited.
reset role;
update project set budget_approved_at = now() where id = 'aaaaaaaa-0000-0000-0000-000000000001';
insert into document (id, project_id, type, file_path)
  select i, 'aaaaaaaa-0000-0000-0000-000000000001', t, 'aaaaaaaa-0000-0000-0000-000000000001/' || i || '/f.pdf'
  from (select gen_random_uuid() as i, t from unnest(array['deed_of_assignment', 'survey_plan',
    'architectural_drawings', 'structural_drawings', 'building_approval']) as t) x;
set local role authenticated;
insert into invite (project_id, phone, role) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000002', 'contractor'),  -- existing user
  ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000003', 'viewer');      -- not signed up yet
insert into invite (project_id, phone, role, expires_at) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000005', 'viewer', now() - interval '1 day');  -- expired
select is((select count(*)::int from membership where role = 'contractor'), 1, 'existing user joins on invite');

select throws_ok($$ insert into invite (project_id, phone, role) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000009', 'owner') $$, '23514', null, 'cannot invite a second owner');
select throws_ok($$ update project set owner_organization_id = (select id from organization limit 1) $$, '42501', null,
  'the owning organisation cannot be changed directly');
reset role;

-- Viewer and late user sign up after being invited.
insert into auth.users (id, phone) values
  ('00000000-0000-0000-0000-000000000003', '2348000000003'),
  ('00000000-0000-0000-0000-000000000005', '2348000000005');
select is((select role from membership where user_id = '00000000-0000-0000-0000-000000000003'), 'viewer',
  'pending invite accepted on sign-up');
select is((select count(*)::int from membership where user_id = '00000000-0000-0000-0000-000000000005'), 0,
  'expired invite is not accepted');

-- ---- as contractor
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000002"}', true);
set local role authenticated;
select ok(can_see_money('aaaaaaaa-0000-0000-0000-000000000001'), 'contractor sees money');
select throws_ok($$ insert into invite (project_id, phone, role) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000008', 'viewer') $$, '42501', null, 'contractor cannot invite');
update project set name = 'hacked';
select is((select name from project), 'Lekki duplex', 'contractor cannot rename project');
reset role;

-- ---- as viewer
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000003"}', true);
set local role authenticated;
select ok(not can_see_money('aaaaaaaa-0000-0000-0000-000000000001'), 'viewer cannot see money by default');
select is((select count(*)::int from invite), 0, 'viewer cannot see invites');
reset role;

-- ---- as outsider
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000004"}', true);
set local role authenticated;
select is((select count(*)::int from project), 0, 'outsider sees no projects');
select is((select count(*)::int from profile), 1, 'outsider sees only own profile');
reset role;

-- ---- owner grants, ends memberships
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
update membership set can_see_money = true where user_id = '00000000-0000-0000-0000-000000000003';
update membership set ended_at = now() where user_id = '00000000-0000-0000-0000-000000000002';
update membership set ended_at = now() where role = 'owner';
select ok((select ended_at is null from membership where role = 'owner' and project_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 'owner cannot end own membership');
reset role;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000003"}', true);
set local role authenticated;
select ok(can_see_money('aaaaaaaa-0000-0000-0000-000000000001'), 'viewer sees money once granted');
reset role;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000002"}', true);
set local role authenticated;
select is((select count(*)::int from project), 0, 'ended contractor loses access');
reset role;

select * from finish();
rollback;
