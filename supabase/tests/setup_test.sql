-- Project setup (migration 10: D40, DM36). Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

-- owner (1), contractor (2)
insert into auth.users (id, phone) values
  ('00000000-0000-0000-0000-000000000001', '2348000000001'),
  ('00000000-0000-0000-0000-000000000002', '2348000000002');

-- A document in this project's documents bucket path, uploaded by whoever is signed in.
create function pg_temp.add_doc(p_type text) returns void language sql as $$
  insert into document (id, project_id, type, file_path)
  select i, 'aaaaaaaa-0000-0000-0000-000000000001', p_type, 'aaaaaaaa-0000-0000-0000-000000000001/' || i || '/f.pdf'
  from (select gen_random_uuid() as i) x
$$;
grant execute on function pg_temp.add_doc(text) to authenticated;

-- ---- owner: nothing set up yet
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
insert into project (id, name) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Lekki duplex');
select is((select budget_approved_at from project), null, 'a new project is not set up');
select throws_ok($$ insert into invite (project_id, phone, role) values ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000002', 'contractor') $$,
  '23514', null, 'no contractor invite before setup');
select lives_ok($$ insert into invite (project_id, phone, role) values ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000009', 'viewer') $$,
  'other roles can still be invited');
select throws_ok($$ update project set budget_approved_at = now() $$, '42501', null, 'the client cannot mark the budget approved');

-- budget
select throws_ok($$ select approve_budget('aaaaaaaa-0000-0000-0000-000000000001', array[100]::bigint[]) $$,
  '23514', null, 'the budget needs one amount per stage');
select throws_ok($$ select approve_budget('aaaaaaaa-0000-0000-0000-000000000001',
  (select array_agg(case when position = 1 then -1 else 100 end order by position) from stage)) $$,
  '23514', null, 'no amount below zero');
select lives_ok($$ select approve_budget('aaaaaaaa-0000-0000-0000-000000000001',
  (select array_agg(position * 100000::bigint order by position) from stage)) $$, 'owner approves the budget');
select is((select amount_kobo from stage_budget sb join stage s on s.id = sb.stage_id where s.position = 3), 300000::bigint,
  'each stage gets its amount, in stage order');
select throws_ok($$ select approve_budget('aaaaaaaa-0000-0000-0000-000000000001',
  (select array_agg(100::bigint) from stage)) $$, '23514', null, 'a budget is approved once');

-- papers: still missing the building approval
select pg_temp.add_doc(t) from unnest(array['c_of_o', 'survey_plan', 'architectural_drawings', 'structural_drawings']) t;
select throws_ok($$ insert into invite (project_id, phone, role) values ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000002', 'contractor') $$,
  '23514', null, 'every needed paper must be in');
select pg_temp.add_doc('building_approval');
select lives_ok($$ insert into invite (project_id, phone, role) values ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000002', 'contractor') $$,
  'contractor invited once the owner''s part is done');
select throws_ok($$ select approve_drawings('aaaaaaaa-0000-0000-0000-000000000001') $$, '42501', null, 'the owner cannot approve the drawings');
insert into storage.objects (bucket_id, name) select 'documents', file_path from document;  -- one file per paper
reset role;

-- ---- contractor
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000002"}', true);
set local role authenticated;
select is((select count(*)::int from document), 3, 'contractor sees drawings and permits only');
select is((select count(*)::int from storage.objects o where o.bucket_id = 'documents'), 3, 'contractor reads only the files of papers they can see');
select throws_ok($$ select pg_temp.add_doc('deed_of_assignment') $$, '42501', null, 'contractor cannot add ownership papers');
select lives_ok($$ select approve_drawings('aaaaaaaa-0000-0000-0000-000000000001') $$, 'contractor approves the drawings');
select isnt((select drawings_approved_at from project), null, 'the project is set up');
reset role;

select * from finish();
rollback;
