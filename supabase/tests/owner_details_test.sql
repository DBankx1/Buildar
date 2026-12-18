-- Owner details and site address (migration 8: DM34, DM35). Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

insert into auth.users (id, phone) values
  ('00000000-0000-0000-0000-000000000001', '2348000000001'),
  ('00000000-0000-0000-0000-000000000002', '2348000000002');

-- ---- as owner
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;

select throws_ok($$ update profile set country = 'FR' where id = '00000000-0000-0000-0000-000000000001' $$,
  '23514', null, 'country must be one of the offered places');
select lives_ok($$ update profile set name = 'Adaeze Okafor', country = 'GB', city = 'London'
  where id = '00000000-0000-0000-0000-000000000001' $$, 'owner saves country and city');
select lives_ok($$ insert into profile_private (email, occupation, date_of_birth)
  values ('adaeze@example.com', 'Pharmacist', '1985-04-02') $$, 'owner saves private details');
select throws_ok($$ insert into profile_private (id, email)
  values ('00000000-0000-0000-0000-000000000002', 'x@example.com') $$, '42501', null,
  'cannot write someone else''s private details');
-- who they are is set once (migration 21); the rest stays theirs to change
select throws_ok($$ update profile set name = 'Ada Okafor' $$, '42501', null, 'name can''t be changed once set');
select throws_ok($$ update profile set country = 'NG' $$, '42501', null, 'country can''t be changed once set');
select throws_ok($$ update profile_private set date_of_birth = '1986-04-02' $$, '42501', null, 'date of birth can''t be changed once set');
select lives_ok($$ update profile set city = 'Manchester', name = 'Adaeze Okafor' $$, 'city changes; the same name is fine');
select lives_ok($$ update profile_private set occupation = 'Doctor', date_of_birth = '1985-04-02' $$, 'occupation changes; the same date is fine');
reset role;
select lives_ok($$ update profile set name = 'Ada Okafor' where id = '00000000-0000-0000-0000-000000000001' $$, 'support can correct a name');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
select throws_ok($$ update profile_private set email = 'not-an-email' $$, '23514', null, 'email must look like one');
select lives_ok($$ insert into profile_private (id, email) values ('00000000-0000-0000-0000-000000000001', 'new@example.com')
  on conflict (id) do update set id = excluded.id, email = excluded.email $$, 'owner can save again (upsert, as the app does)');

insert into project (id, name, address, address_lat, address_lng) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Lekki duplex', 'Admiralty Way, Lekki Phase 1', 6.4474, 3.4700);
select is((select site_lat from project), null::double precision, 'the picked address does not set the exact site pin');
-- The owner's part of setup is done (migration 10), so a contractor can be invited.
reset role;
update project set budget_approved_at = now() where id = 'aaaaaaaa-0000-0000-0000-000000000001';
insert into document (id, project_id, type, file_path)
  select i, 'aaaaaaaa-0000-0000-0000-000000000001', t, 'aaaaaaaa-0000-0000-0000-000000000001/' || i || '/f.pdf'
  from (select gen_random_uuid() as i, t from unnest(array['deed_of_assignment', 'survey_plan',
    'architectural_drawings', 'structural_drawings', 'building_approval']) as t) x;
set local role authenticated;
insert into invite (project_id, phone, role) values ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000002', 'contractor');

-- ---- as contractor (teammate)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000002"}', true);
select is((select city from profile where id = '00000000-0000-0000-0000-000000000001'), 'Manchester', 'team sees the owner''s city');
select is((select count(*)::int from profile_private), 0, 'team cannot see the owner''s email or date of birth');
select is((select address from project), 'Admiralty Way, Lekki Phase 1', 'team sees the site address');

-- avatar colour (migration 22): one of the four, picked for everyone, and not theirs to change
select is((select count(*)::int from profile where avatar_colour in ('purple', 'orange', 'green', 'grey')), 2, 'everyone has an avatar colour');
select throws_ok($$ update profile set avatar_colour = 'green' where id = '00000000-0000-0000-0000-000000000002' $$,
  '42501', null, 'the colour is kept, not edited from the app');
reset role;
select throws_ok($$ update profile set avatar_colour = 'pink' $$, '23514', null, 'only the four colours');

select * from finish();
rollback;
