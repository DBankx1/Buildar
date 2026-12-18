-- The contractor marks the exact site (migration 17). Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

-- owner (1), contractor (2), viewer (3)
insert into auth.users (id, phone) values
  ('00000000-0000-0000-0000-000000000001', '2348000000001'),
  ('00000000-0000-0000-0000-000000000002', '2348000000002'),
  ('00000000-0000-0000-0000-000000000003', '2348000000003');
create function pg_temp.as_user(p int) returns void language sql as $$
  select set_config('request.jwt.claims', format('{"sub":"00000000-0000-0000-0000-00000000000%s"}', p), true)
$$;
grant execute on function pg_temp.as_user(int) to authenticated;

-- ---- the owner picks the address and finishes their part
select pg_temp.as_user(1);
set local role authenticated;
insert into project (id, name, address, address_lat, address_lng)
  values ('aaaaaaaa-0000-0000-0000-000000000001', 'Lekki duplex', 'Admiralty Way, Lekki Phase 1', 6.4474, 3.4720);
reset role;
update project set budget_approved_at = now();
insert into document (id, project_id, type, file_path)
  select i, 'aaaaaaaa-0000-0000-0000-000000000001', t, 'aaaaaaaa-0000-0000-0000-000000000001/' || i || '/f.pdf'
  from (select gen_random_uuid() as i, t from unnest(array['c_of_o', 'survey_plan', 'architectural_drawings',
    'structural_drawings', 'building_approval']) as t) x;
select pg_temp.as_user(1);
set local role authenticated;
insert into invite (project_id, phone, role) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000002', 'contractor'),
  ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000003', 'viewer');
select throws_ok($$ select pin_site('aaaaaaaa-0000-0000-0000-000000000001', 6.4475, 3.4721) $$, '42501', null, 'the owner does not mark the site');
select throws_ok($$ update project set site_lat = 6.4475 $$, '42501', null, 'nobody sets the site by hand');
reset role;

-- ---- the contractor marks it
select pg_temp.as_user(2);
set local role authenticated;
select throws_ok($$ insert into evidence (project_id, stage_id, kind, media_path, lat, lng, captured_at)
  select project_id, id, 'photo', 'aaaaaaaa-0000-0000-0000-000000000001/x/p.jpg', 6.4475, 3.4721, now() from stage where position = 1 $$,
  '23514', null, 'no photos before the site is marked');
select throws_ok($$ select pin_site('aaaaaaaa-0000-0000-0000-000000000001', 6.4537, 3.4720) $$, '23514', null, 'not 700 m from the owner''s address');
select lives_ok($$ select pin_site('aaaaaaaa-0000-0000-0000-000000000001', 6.4486, 3.4724) $$, 'within 500 m');
select is((select site_lat from project), 6.4486::float8, 'the pin is the site');
select is((select payload->>'from_address_m' from activity_event where type = 'site_pinned'), '141', 'the update says how far it moved from the address');
select lives_ok($$ insert into evidence (id, project_id, stage_id, kind, media_path, lat, lng, captured_at)
  select 'eeeeeeee-0000-0000-0000-000000000001', project_id, id, 'photo',
    'aaaaaaaa-0000-0000-0000-000000000001/eeeeeeee-0000-0000-0000-000000000001/p.jpg', 6.4487, 3.4724, now() from stage where position = 1 $$,
  'photos once it is marked');
select pin_site('aaaaaaaa-0000-0000-0000-000000000001', 6.4480, 3.4724);
select is((select payload->>'moved' from activity_event where type = 'site_pinned' order by created_at desc, (payload->>'lat') limit 1), 'true',
  'moving it again is a new update');
reset role;

-- ---- the owner and the team hear of it
select pg_temp.as_user(1);
set local role authenticated;
select is((select count(*)::int from activity_event where type = 'site_pinned'), 2, 'the owner sees each pin');
reset role;
select pg_temp.as_user(3);
set local role authenticated;
select throws_ok($$ select pin_site('aaaaaaaa-0000-0000-0000-000000000001', 6.4475, 3.4721) $$, '42501', null, 'a viewer does not mark the site');
reset role;

select * from finish();
rollback;
