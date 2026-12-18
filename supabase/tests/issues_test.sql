-- Issues (migration 4: DM5, DM6). Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

-- owner (1), contractor (2), surveyor (3), viewer (4), outsider (5)
insert into auth.users (id, phone) values
  ('00000000-0000-0000-0000-000000000001', '2348000000001'),
  ('00000000-0000-0000-0000-000000000002', '2348000000002'),
  ('00000000-0000-0000-0000-000000000003', '2348000000003'),
  ('00000000-0000-0000-0000-000000000004', '2348000000004'),
  ('00000000-0000-0000-0000-000000000005', '2348000000005');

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
  ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000003', 'surveyor'),
  ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000004', 'viewer');
reset role;

-- ---- surveyor fails a check (with photo) -> issue opens automatically
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000003"}', true);
set local role authenticated;
insert into evidence (id, project_id, stage_id, kind, media_path, lat, lng, captured_at)
select 'eeeeeeee-0000-0000-0000-000000000001', project_id, id, 'photo',
       'aaaaaaaa-0000-0000-0000-000000000001/eeeeeeee-0000-0000-0000-000000000001/p.jpg', 6.4, 3.4, now()
from stage where name = 'Foundation';
insert into checklist_result (project_id, checklist_item_id, result, note, evidence_id)
select project_id, id, 'fail', 'Trench only 600 mm deep', 'eeeeeeee-0000-0000-0000-000000000001'
from checklist_item where label = 'Trench width and depth match the drawing';

select is((select title from issue), 'Trench width and depth match the drawing', 'failed check opens an issue');
select is((select status from issue), 'open', 'auto issue starts open');
reset role;

-- ---- contractor
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000002"}', true);
set local role authenticated;
select lives_ok($$ insert into issue (project_id, stage_id, title)
  select project_id, id, 'Rebar delivery short by 20 lengths' from stage where name = 'Foundation' $$, 'contractor raises an issue');
select throws_ok($$ insert into issue (project_id, stage_id, title, status)
  select project_id, id, 'x', 'closed' from stage where name = 'Foundation' $$, '42501', null, 'cannot set status on insert');
select throws_ok($$ update issue set status = 'closed' $$, '42501', null, 'status cannot be edited directly');

select throws_ok($$ insert into issue_update (project_id, issue_id, action)
  select project_id, id, 'resolve' from issue where checklist_result_id is not null $$, '23514', null, 'resolving needs evidence');

insert into evidence (id, project_id, stage_id, kind, media_path, lat, lng, captured_at)
select 'eeeeeeee-0000-0000-0000-000000000002', project_id, id, 'photo',
       'aaaaaaaa-0000-0000-0000-000000000001/eeeeeeee-0000-0000-0000-000000000002/p.jpg', 6.4, 3.4, now()
from stage where name = 'Foundation';
insert into issue_update (project_id, issue_id, action, note, evidence_id)
select project_id, id, 'resolve', 'Re-dug to 900 mm', 'eeeeeeee-0000-0000-0000-000000000002'
from issue where checklist_result_id is not null;
select is((select status from issue where checklist_result_id is not null), 'resolved', 'contractor resolves with evidence');

select throws_ok($$ insert into issue_update (project_id, issue_id, action)
  select project_id, id, 'close' from issue where checklist_result_id is not null $$, '42501', null, 'contractor cannot close');
select throws_ok($$ update issue_update set note = 'edited' $$, '42501', null, 'issue history is append-only');
reset role;

-- ---- viewer / outsider
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000004"}', true);
set local role authenticated;
select throws_ok($$ insert into issue (project_id, stage_id, title)
  select project_id, id, 'x' from stage where name = 'Foundation' $$, '42501', null, 'viewer cannot raise issues');
reset role;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000005"}', true);
set local role authenticated;
select is((select count(*)::int from issue), 0, 'outsider sees no issues');
reset role;

-- ---- owner closes, reopens
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
select throws_ok($$ insert into issue_update (project_id, issue_id, action)
  select project_id, id, 'close' from issue where title like 'Rebar%' $$, '42501', null, 'cannot close an issue that is still open');

insert into issue_update (project_id, issue_id, action) select project_id, id, 'close' from issue where checklist_result_id is not null;
select is((select status from issue where checklist_result_id is not null), 'closed', 'owner closes a resolved issue');

select throws_ok($$ insert into issue_update (project_id, issue_id, action)
  select project_id, id, 'reopen' from issue where checklist_result_id is not null $$, '23514', null, 'reopening needs a note');
insert into issue_update (project_id, issue_id, action, note)
select project_id, id, 'reopen', 'Water in trench again after rain' from issue where checklist_result_id is not null;
select is((select status from issue where checklist_result_id is not null), 'open', 'owner reopens with a note');
select is((select count(*)::int from issue_update), 3, 'every status change is kept');
reset role;

select * from finish();
rollback;
