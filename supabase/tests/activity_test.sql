-- Activity events (migration 7: DM12). Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

-- owner (1), contractor (2), viewer (3), outsider (4)
insert into auth.users (id, phone) values
  ('00000000-0000-0000-0000-000000000001', '2348000000001'),
  ('00000000-0000-0000-0000-000000000002', '2348000000002'),
  ('00000000-0000-0000-0000-000000000003', '2348000000003'),
  ('00000000-0000-0000-0000-000000000004', '2348000000004');

-- ---- owner sets up
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
insert into project (id, name, site_lat, site_lng) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Lekki duplex', 6.4474, 3.4720);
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
  ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000003', 'viewer');
reset role;
insert into stage_budget (stage_id, project_id, amount_kobo) select id, project_id, 100000000 from stage where name = 'Site clearing' and project_id = 'aaaaaaaa-0000-0000-0000-000000000001';
set local role authenticated;
insert into payment (project_id, amount_kobo, paid_to)
  values ('aaaaaaaa-0000-0000-0000-000000000001', 50000000, '00000000-0000-0000-0000-000000000002');
select is((select count(*)::int from activity_event where type = 'member_joined'), 3, 'owner and invitees joining are logged');
select is((select actor_id from activity_event where type = 'payment_recorded'), '00000000-0000-0000-0000-000000000001'::uuid,
  'events record who did it');
reset role;

-- ---- contractor works the stage
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000002"}', true);
set local role authenticated;
select start_stage((select id from stage where name = 'Site clearing'));
insert into evidence (id, project_id, stage_id, kind, media_path, lat, lng, captured_at)
select 'eeeeeeee-0000-0000-0000-000000000001', project_id, id, 'photo',
       'aaaaaaaa-0000-0000-0000-000000000001/eeeeeeee-0000-0000-0000-000000000001/p.jpg', 6.4700, 3.4720, now()
from stage where name = 'Site clearing';
insert into submission (project_id, stage_id, evidence_ids)
select project_id, id, array['eeeeeeee-0000-0000-0000-000000000001'::uuid] from stage where name = 'Site clearing';
insert into expense (project_id, stage_id, amount_kobo, category)
select project_id, id, 90000000, 'labour' from stage where name = 'Site clearing';
update payment set contractor_status = 'confirmed';

select is((select count(*)::int from activity_event where type in ('stage_started', 'evidence_posted', 'stage_submitted')), 3,
  'starting, posting evidence and submitting are logged');
select ok((select (payload ->> 'distance_m')::float > 2000 from activity_event where type = 'evidence_posted'),
  'evidence event carries the distance so the app can flag off-site photos');
select is((select count(*)::int from activity_event where type = 'budget_alert'), 2, 'budget alerts are logged (stage + project)');
select is((select payload ->> 'contractor_status' from activity_event where type = 'payment_answered'), 'confirmed',
  'payment answer is logged');
select throws_ok($$ insert into activity_event (project_id, type, subject_id, payload)
  values ('aaaaaaaa-0000-0000-0000-000000000001', 'fake', gen_random_uuid(), '{}') $$, '42501', null, 'clients cannot write events');
select throws_ok($$ update activity_event set type = 'x' $$, '42501', null, 'events are append-only');
reset role;

-- ---- owner rejects
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
insert into decision (project_id, submission_id, outcome, reason)
select project_id, id, 'rejected', 'Photo taken 2.5 km away' from submission;
select is((select payload ->> 'outcome' from activity_event where type = 'stage_decided'), 'rejected', 'decision is logged with its outcome');
reset role;

-- ---- viewer sees work events but not money events
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000003"}', true);
set local role authenticated;
select is((select count(*)::int from activity_event where is_money), 0, 'viewer cannot see money events');
select ok((select count(*)::int from activity_event where type = 'stage_decided') = 1, 'viewer sees stage events');
reset role;

-- ---- outsider sees nothing; a removed member stops seeing the feed
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000004"}', true);
set local role authenticated;
select is((select count(*)::int from activity_event), 0, 'outsider sees no events');
reset role;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
update membership set ended_at = now() where user_id = '00000000-0000-0000-0000-000000000003';
select is((select count(*)::int from activity_event where type = 'member_left'), 1, 'removing a member is logged');
reset role;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000003"}', true);
set local role authenticated;
select is((select count(*)::int from activity_event), 0, 'removed member no longer sees the feed');
reset role;

select * from finish();
rollback;
