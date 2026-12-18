-- Evidence, submissions, decisions, evidence bucket (migration 3). Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(27);

-- owner (1), contractor (2), surveyor (3), viewer (4), outsider (5)
insert into auth.users (id, phone) values
  ('00000000-0000-0000-0000-000000000001', '2348000000001'),
  ('00000000-0000-0000-0000-000000000002', '2348000000002'),
  ('00000000-0000-0000-0000-000000000003', '2348000000003'),
  ('00000000-0000-0000-0000-000000000004', '2348000000004'),
  ('00000000-0000-0000-0000-000000000005', '2348000000005');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
insert into project (id, name, site_lat, site_lng)
  values ('aaaaaaaa-0000-0000-0000-000000000001', 'Lekki duplex', 6.4474, 3.4720);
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

-- ================= contractor posts evidence =================
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000002"}', true);
set local role authenticated;

insert into evidence (id, project_id, stage_id, kind, media_path, lat, lng, captured_at)
select 'eeeeeeee-0000-0000-0000-000000000001', project_id, id, 'photo',
       'aaaaaaaa-0000-0000-0000-000000000001/eeeeeeee-0000-0000-0000-000000000001/p.jpg', 6.4475, 3.4721, now()
from stage where name = 'Site clearing';
insert into evidence (id, project_id, stage_id, kind, media_path, lat, lng, captured_at)
select 'eeeeeeee-0000-0000-0000-000000000002', project_id, id, 'photo',
       'aaaaaaaa-0000-0000-0000-000000000001/eeeeeeee-0000-0000-0000-000000000002/p.jpg', 6.4700, 3.4720, now()
from stage where name = 'Site clearing';
-- photo on another stage, used to test submissions
insert into evidence (id, project_id, stage_id, kind, media_path, lat, lng, captured_at)
select 'eeeeeeee-0000-0000-0000-000000000003', project_id, id, 'photo',
       'aaaaaaaa-0000-0000-0000-000000000001/eeeeeeee-0000-0000-0000-000000000003/p.jpg', 6.4475, 3.4721, now()
from stage where name = 'Setting out';

select ok((select distance_m < 200 from evidence where id = 'eeeeeeee-0000-0000-0000-000000000001'), 'on-site photo is within 200 m');
select ok((select distance_m > 2000 from evidence where id = 'eeeeeeee-0000-0000-0000-000000000002'), 'off-site photo shows its distance');

-- a general photo of the site, for no stage (migration 20)
select lives_ok($$ insert into evidence (id, project_id, kind, media_path, lat, lng, captured_at)
  values ('eeeeeeee-0000-0000-0000-000000000009', 'aaaaaaaa-0000-0000-0000-000000000001', 'photo',
          'aaaaaaaa-0000-0000-0000-000000000001/eeeeeeee-0000-0000-0000-000000000009/p.jpg', 6.4475, 3.4721, now()) $$,
  'a photo can be for no stage');
select throws_ok($$ insert into evidence (id, project_id, stage_id, kind, media_path, lat, lng, captured_at)
  values ('eeeeeeee-0000-0000-0000-000000000008', 'aaaaaaaa-0000-0000-0000-000000000001', gen_random_uuid(), 'photo', 'aaaaaaaa-0000-0000-0000-000000000001/eeeeeeee-0000-0000-0000-000000000008/p.jpg', 6.4, 3.4, now()) $$,
  '23503', null, 'a stage that is set must still be one of the project''s');

select throws_ok($$ insert into evidence (project_id, stage_id, kind, media_path, lat, lng, captured_at, created_at)
  select project_id, id, 'photo', 'x', 6.4, 3.4, now(), now() - interval '9 days' from stage where name = 'Site clearing' $$,
  '42501', null, 'cannot forge the server time');
select throws_ok($$ insert into evidence (project_id, stage_id, kind, media_path, lat, lng, captured_at, author_id)
  select project_id, id, 'photo', project_id || '/' || gen_random_uuid() || '/p.jpg', 6.4, 3.4, now(),
         '00000000-0000-0000-0000-000000000003' from stage where name = 'Site clearing' $$,
  '42501', null, 'cannot post as someone else');
select throws_ok($$ insert into evidence (project_id, stage_id, kind, media_path, lat, lng, captured_at)
  select project_id, id, 'photo', 'some/other/path.jpg', 6.4, 3.4, now() from stage where name = 'Site clearing' $$,
  '23514', null, 'media path must sit under the project and evidence id');
select throws_ok($$ update evidence set lat = 0 $$, '42501', null, 'evidence is append-only');

-- checklist fail now needs a photo
select throws_ok($$ insert into checklist_result (project_id, checklist_item_id, result, note)
  select project_id, id, 'fail', 'beacon missing' from checklist_item where label = 'Boundary beacons located and intact' $$,
  '23514', null, 'a fail needs a photo');
select lives_ok($$ insert into checklist_result (project_id, checklist_item_id, result, note, evidence_id)
  select project_id, id, 'fail', 'beacon missing', 'eeeeeeee-0000-0000-0000-000000000001'
  from checklist_item where label = 'Boundary beacons located and intact' $$, 'a fail with a photo is accepted');

-- ================= submissions =================
select throws_ok($$ insert into submission (project_id, stage_id, evidence_ids)
  select project_id, id, array['eeeeeeee-0000-0000-0000-000000000001'::uuid] from stage where name = 'Site clearing' $$,
  '23514', null, 'cannot submit a stage that has not started');

select start_stage((select id from stage where name = 'Site clearing'));
select start_stage((select id from stage where name = 'Setting out'));

select throws_ok($$ insert into submission (project_id, stage_id, evidence_ids)
  select project_id, id, array['eeeeeeee-0000-0000-0000-000000000003'::uuid] from stage where name = 'Site clearing' $$,
  '23514', null, 'cannot submit evidence from another stage');
select throws_ok($$ insert into submission (project_id, stage_id, evidence_ids)
  select project_id, id, '{}' from stage where name = 'Site clearing' $$,
  '23514', null, 'a submission needs evidence');

insert into submission (id, project_id, stage_id, evidence_ids, note)
select '55555555-0000-0000-0000-000000000001', project_id, id,
       array['eeeeeeee-0000-0000-0000-000000000001'::uuid, 'eeeeeeee-0000-0000-0000-000000000002'::uuid], 'Site is clear'
from stage where name = 'Site clearing';
select is((select status from stage where name = 'Site clearing'), 'submitted', 'submitting moves the stage to submitted');

select throws_ok($$ insert into submission (project_id, stage_id, evidence_ids)
  select project_id, id, array['eeeeeeee-0000-0000-0000-000000000001'::uuid] from stage where name = 'Site clearing' $$,
  '23514', null, 'cannot submit again while waiting for a decision');
select throws_ok($$ insert into decision (project_id, submission_id, outcome)
  values ('aaaaaaaa-0000-0000-0000-000000000001', '55555555-0000-0000-0000-000000000001', 'approved') $$,
  '42501', null, 'contractor cannot decide');
reset role;

-- ================= surveyor / viewer / outsider =================
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000003"}', true);
set local role authenticated;
select throws_ok($$ insert into submission (project_id, stage_id, evidence_ids)
  select project_id, id, array['eeeeeeee-0000-0000-0000-000000000003'::uuid] from stage where name = 'Setting out' $$,
  '42501', null, 'surveyor cannot submit a stage');
reset role;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000004"}', true);
set local role authenticated;
select is((select count(*)::int from evidence), 4, 'viewer sees evidence');
select throws_ok($$ insert into evidence (project_id, stage_id, kind, media_path, lat, lng, captured_at)
  select project_id, id, 'photo', project_id || '/' || gen_random_uuid() || '/p.jpg', 6.4, 3.4, now()
  from stage where name = 'Site clearing' $$, '42501', null, 'viewer cannot post evidence');
reset role;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000005"}', true);
set local role authenticated;
select is((select count(*)::int from evidence) + (select count(*)::int from submission), 0, 'outsider sees no evidence');
select throws_ok($$ insert into storage.objects (bucket_id, name)
  values ('evidence', 'aaaaaaaa-0000-0000-0000-000000000001/x/p.jpg') $$, '42501', null, 'outsider cannot upload to the project');
reset role;

-- ================= owner decides =================
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
select throws_ok($$ insert into decision (project_id, submission_id, outcome)
  values ('aaaaaaaa-0000-0000-0000-000000000001', '55555555-0000-0000-0000-000000000001', 'rejected') $$,
  '23514', null, 'a rejection needs a reason');

insert into decision (project_id, submission_id, outcome, reason, evidence_id)
values ('aaaaaaaa-0000-0000-0000-000000000001', '55555555-0000-0000-0000-000000000001', 'rejected',
        'Photo 2 was taken 2.5 km away', 'eeeeeeee-0000-0000-0000-000000000002');
select is((select status from stage where name = 'Site clearing'), 'in_progress', 'rejection sends the stage back');

select lives_ok($$ insert into storage.objects (bucket_id, name)
  values ('evidence', 'aaaaaaaa-0000-0000-0000-000000000001/eeeeeeee-0000-0000-0000-000000000009/p.jpg') $$,
  'member uploads a file to the project folder');
reset role;

-- contractor resubmits, owner approves
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000002"}', true);
set local role authenticated;
insert into submission (id, project_id, stage_id, evidence_ids)
select '55555555-0000-0000-0000-000000000002', project_id, id, array['eeeeeeee-0000-0000-0000-000000000001'::uuid]
from stage where name = 'Site clearing';
reset role;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
select throws_ok($$ insert into decision (project_id, submission_id, outcome)
  values ('aaaaaaaa-0000-0000-0000-000000000001', '55555555-0000-0000-0000-000000000001', 'approved') $$,
  '23505', null, 'an old submission cannot be decided again');
insert into decision (project_id, submission_id, outcome)
values ('aaaaaaaa-0000-0000-0000-000000000001', '55555555-0000-0000-0000-000000000002', 'approved');
select is((select status from stage where name = 'Site clearing'), 'approved', 'approval completes the stage');
select is((select count(*)::int from submission where stage_id = (select id from stage where name = 'Site clearing')), 2,
  'both submission rounds are kept');
reset role;

select * from finish();
rollback;
