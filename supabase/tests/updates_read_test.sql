-- Read and unread updates (migration 12: DM38). Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

-- owner (1), contractor (2)
insert into auth.users (id, phone) values
  ('00000000-0000-0000-0000-000000000001', '2348000000001'),
  ('00000000-0000-0000-0000-000000000002', '2348000000002');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
insert into project (id, name, site_lat, site_lng) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Lekki duplex', 6.4474, 3.4720);
reset role;
update project set budget_approved_at = now() where id = 'aaaaaaaa-0000-0000-0000-000000000001';
insert into document (id, project_id, type, file_path)
  select i, 'aaaaaaaa-0000-0000-0000-000000000001', t, 'aaaaaaaa-0000-0000-0000-000000000001/' || i || '/f.pdf'
  from (select gen_random_uuid() as i, t from unnest(array['deed_of_assignment', 'survey_plan',
    'architectural_drawings', 'structural_drawings', 'building_approval']) as t) x;
-- Events from earlier in the build, so "read up to" times can fall between them.
insert into activity_event (project_id, actor_id, type, subject_id, payload, created_at) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'stage_started', gen_random_uuid(), '{}', now() - interval '2 days'),
  ('aaaaaaaa-0000-0000-0000-000000000001', null, 'budget_alert', gen_random_uuid(), '{}', now() - interval '1 day');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
insert into invite (project_id, phone, role) values ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000002', 'contractor');
reset role;

-- ---- the contractor has never opened Updates
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000002"}', true);
set local role authenticated;
select is(unread_updates(), (select count(*)::int from activity_event where actor_id is distinct from auth.uid()),
  'with nothing read, every visible event someone else caused is unread');
select ok(unread_updates() > 0, 'the owner''s and the system''s events count');
reset role;
insert into activity_event (project_id, actor_id, type, subject_id, payload, created_at)
  select 'aaaaaaaa-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'evidence_posted', gen_random_uuid(),
    '{"stage_id":"bbbbbbbb-0000-0000-0000-000000000001"}', now() - interval '12 hours' from generate_series(1, 3);
set local role authenticated;
select is(unread_updates(), (select count(*)::int from activity_event where actor_id is distinct from auth.uid()) - 2,
  'three photos of one stage by one person count once, as the feed shows them');
select mark_updates_read(now() - interval '36 hours');
select is(unread_updates(), (select count(*)::int from activity_event where actor_id is distinct from auth.uid() and created_at > now() - interval '36 hours') - 2,
  'events after the read time stay unread');
select mark_updates_read(now() - interval '3 days');
select is((select read_at from updates_read), now() - interval '36 hours', 'the read time never moves back');
select mark_updates_read(now() + interval '1 day');
select is((select read_at from updates_read), now(), 'the read time is never later than now, so future events stay unread');
select is(unread_updates(), 0, 'after reading up to now nothing is unread');
select throws_ok($$ update updates_read set read_at = now() + interval '1 year' $$, '42501', null, 'the read time is written only through the function');
reset role;

-- ---- the owner's own actions never count for the owner
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
select is(unread_updates(), (select count(*)::int from activity_event where actor_id is distinct from auth.uid()),
  'your own actions are never unread');
select is((select count(*)::int from updates_feed() where actor_id = auth.uid()), 0, 'the feed never shows your own actions');
select ok(exists (select 1 from updates_feed() where actor_id is null), 'events nobody caused (budget alerts) still show');
reset role;

-- ---- the feed and the badge agree: after reading, a new event by someone else shows in both
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000002"}', true);
set local role authenticated;
select mark_updates_read(now());
reset role;
insert into activity_event (project_id, actor_id, type, subject_id, payload, created_at) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'stage_started', gen_random_uuid(), '{}', now() + interval '1 minute'),
  ('aaaaaaaa-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'stage_started', gen_random_uuid(), '{}', now() + interval '1 minute');
set local role authenticated;
select is(unread_updates(), (select count(*)::int from updates_feed() where created_at > now()),
  'the unread count is exactly the new lines in the feed: the contractor''s own start is in neither');
reset role;

select * from finish();
rollback;
