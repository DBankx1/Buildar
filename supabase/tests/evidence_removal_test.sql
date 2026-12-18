-- Removing a site photo (migration 23, DM47). Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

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

-- the contractor posts two photos; one becomes proof on a checklist
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000002"}', true);
set local role authenticated;
insert into evidence (id, project_id, stage_id, kind, media_path, original_path, lat, lng, captured_at)
select v.id::uuid, project_id, s.id, 'photo',
       'aaaaaaaa-0000-0000-0000-000000000001/' || v.id || '/photo.webp',
       'aaaaaaaa-0000-0000-0000-000000000001/' || v.id || '/photo.jpg', 6.4475, 3.4721, now()
from stage s, (values ('eeeeeeee-0000-0000-0000-000000000001'), ('eeeeeeee-0000-0000-0000-000000000002')) v(id)
where s.name = 'Site clearing';
insert into checklist_result (project_id, checklist_item_id, result, note, evidence_id)
select project_id, id, 'fail', 'beacon missing', 'eeeeeeee-0000-0000-0000-000000000002'
from checklist_item where label = 'Boundary beacons located and intact';

select ok(can_remove_evidence('eeeeeeee-0000-0000-0000-000000000001'), 'the person who took a photo can remove it');
select ok(not can_remove_evidence('eeeeeeee-0000-0000-0000-000000000002'), 'not once it is proof on a checklist');
select throws_ok($$ select remove_evidence('eeeeeeee-0000-0000-0000-000000000002') $$, '42501', null, 'removing proof is refused');
select throws_ok($$ update evidence set removed_at = now() where id = 'eeeeeeee-0000-0000-0000-000000000001' $$,
  '42501', null, 'removal only goes through remove_evidence');

-- the owner can't remove the contractor's photo
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
select ok(not can_remove_evidence('eeeeeeee-0000-0000-0000-000000000001'), 'someone else can''t remove it');
select throws_ok($$ select remove_evidence('eeeeeeee-0000-0000-0000-000000000001') $$, '42501', null, 'the owner is refused');

-- the contractor removes it
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000002"}', true);
select lives_ok($$ select remove_evidence('eeeeeeee-0000-0000-0000-000000000001') $$, 'the author removes their photo');
select is((select count(*)::int from evidence where id = 'eeeeeeee-0000-0000-0000-000000000001'), 0, 'hidden from its author');
select throws_ok($$ select remove_evidence('eeeeeeee-0000-0000-0000-000000000001') $$, '42501', null, 'can''t be removed twice');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
select is((select count(*)::int from evidence where id = 'eeeeeeee-0000-0000-0000-000000000001'), 0, 'hidden from the rest of the team');
reset role;
select is((select count(*)::int from activity_event where type = 'evidence_removed'
  and subject_id = 'eeeeeeee-0000-0000-0000-000000000001'), 1, 'the team hears it was removed; the row stays on record');

select * from finish();
rollback;
