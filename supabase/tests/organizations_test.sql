-- Organisations, stage 1 (migration 15, DM41). Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

-- Ada owns a project; Tunde is its contractor; Sarah works for Prime Surveyors; Obi is an outsider.
insert into auth.users (id, phone) values
  ('0f000000-0000-0000-0000-000000000001', '2348100000001'),  -- Ada
  ('0f000000-0000-0000-0000-000000000002', '2348100000002'),  -- Tunde
  ('0f000000-0000-0000-0000-000000000003', '2348100000003'),  -- Sarah
  ('0f000000-0000-0000-0000-000000000004', '2348100000004');  -- Obi

create function pg_temp.as_user(p uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p)::text, true)
$$;
create function pg_temp.workspace(p uuid) returns uuid language sql as $$
  select id from organization where created_by = p and type = 'personal'
$$;

select is((select count(*)::int from organization_member m join organization o on o.id = m.organization_id
  where m.user_id = '0f000000-0000-0000-0000-000000000001' and o.type = 'personal' and m.role = 'owner'), 1,
  'sign-up creates a personal workspace with the person as its owner');
select throws_ok($$ insert into organization (name, type, created_by) values ('Again', 'personal', '0f000000-0000-0000-0000-000000000001') $$,
  '23505', null, 'one personal workspace per person');

-- ---- Ada creates a project
select pg_temp.as_user('0f000000-0000-0000-0000-000000000001');
set local role authenticated;
select lives_ok($$ insert into project (id, name) values ('0e000000-0000-0000-0000-000000000001', 'Ikeja terrace') returning id $$,
  'creating a project needs no organisation from the app');
select is((select owner_organization_id from project where id = '0e000000-0000-0000-0000-000000000001'),
  pg_temp.workspace('0f000000-0000-0000-0000-000000000001'), 'the creator''s personal workspace owns it');
select is((select organization_id from membership where project_id = '0e000000-0000-0000-0000-000000000001' and role = 'owner'),
  pg_temp.workspace('0f000000-0000-0000-0000-000000000001'), 'the owner member acts for the owning workspace');
select is((select capacities from project_organization where project_id = '0e000000-0000-0000-0000-000000000001'),
  array['client'], 'the owning workspace takes part as the client');
select throws_ok(format($$ insert into project (name, owner_organization_id) values ('Not mine', %L) $$,
  pg_temp.workspace('0f000000-0000-0000-0000-000000000004')), '42501', null, 'cannot create a project for someone else''s organisation');

-- ---- a company takes part; Tunde joins as himself (set up as postgres: company functions are stage 2)
reset role;
insert into organization (id, name, type, created_by) values ('0c000000-0000-0000-0000-000000000001', 'Prime Surveyors', 'company', '0f000000-0000-0000-0000-000000000003');
insert into organization_member (organization_id, user_id, role) values ('0c000000-0000-0000-0000-000000000001', '0f000000-0000-0000-0000-000000000003', 'admin');
insert into membership (project_id, user_id, role) values ('0e000000-0000-0000-0000-000000000001', '0f000000-0000-0000-0000-000000000002', 'contractor');

select throws_ok($$ insert into membership (project_id, user_id, role, organization_id) values
  ('0e000000-0000-0000-0000-000000000001', '0f000000-0000-0000-0000-000000000003', 'surveyor', '0c000000-0000-0000-0000-000000000001') $$,
  '23514', null, 'a company must take part in the project before its people join for it');
insert into project_organization (project_id, organization_id, capacities, status) values
  ('0e000000-0000-0000-0000-000000000001', '0c000000-0000-0000-0000-000000000001', array['surveyor', 'consultant'], 'active');
select throws_ok($$ insert into membership (project_id, user_id, role, organization_id) values
  ('0e000000-0000-0000-0000-000000000001', '0f000000-0000-0000-0000-000000000004', 'viewer', '0c000000-0000-0000-0000-000000000001') $$,
  '23514', null, 'only the company''s own members join for it');

-- ---- Sarah administers the company but has no project membership
select pg_temp.as_user('0f000000-0000-0000-0000-000000000003');
set local role authenticated;
select is_empty($$ select 1 from project where id = '0e000000-0000-0000-0000-000000000001' $$,
  'belonging to a taking-part company grants no project data');
select isnt_empty($$ select 1 from project_organization where organization_id = '0c000000-0000-0000-0000-000000000001' $$,
  'a company admin sees where the company takes part');

-- ---- Tunde, on the project as himself
select pg_temp.as_user('0f000000-0000-0000-0000-000000000002');
select is((select name from organization where id = '0c000000-0000-0000-0000-000000000001'), 'Prime Surveyors',
  'project members see the names of companies on their project');
select is_empty($$ select 1 from organization_member where organization_id = '0c000000-0000-0000-0000-000000000001' $$,
  'only a company''s own members see its member list');

-- ---- Obi, outside everything
select pg_temp.as_user('0f000000-0000-0000-0000-000000000004');
select is_empty($$ select 1 from organization where id = '0c000000-0000-0000-0000-000000000001' $$, 'outsiders do not see a company');
select is((select count(*)::int from organization), 1, 'an outsider sees only their own workspace');

-- ---- the creator keeps no access of their own once their membership ends
reset role;
update project set created_at = now() - interval '1 day' where id = '0e000000-0000-0000-0000-000000000001';
update membership set ended_at = now() where project_id = '0e000000-0000-0000-0000-000000000001' and role = 'owner';
select pg_temp.as_user('0f000000-0000-0000-0000-000000000001');
set local role authenticated;
select is_empty($$ select 1 from project where id = '0e000000-0000-0000-0000-000000000001' $$,
  'creating a project gives no lasting access beyond the membership');

-- ---- an ended owner can be replaced (transfer, "name a new owner")
reset role;
select lives_ok($$ insert into membership (project_id, user_id, role) values
  ('0e000000-0000-0000-0000-000000000001', '0f000000-0000-0000-0000-000000000004', 'owner') $$,
  'one owner at a time: a new owner can follow an ended one');

select * from finish();
rollback;
