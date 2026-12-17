-- Documents tab (migration 11: D41, DM37). Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

-- owner (1), contractor (2), viewer (3)
insert into auth.users (id, phone) values
  ('00000000-0000-0000-0000-000000000001', '2348000000001'),
  ('00000000-0000-0000-0000-000000000002', '2348000000002'),
  ('00000000-0000-0000-0000-000000000003', '2348000000003');

create function pg_temp.add_doc(p_type text) returns uuid language sql as $$
  insert into document (id, project_id, type, file_path)
  select i, 'aaaaaaaa-0000-0000-0000-000000000001', p_type, 'aaaaaaaa-0000-0000-0000-000000000001/' || i || '/f.pdf'
  from (select gen_random_uuid() as i) x returning id
$$;
grant execute on function pg_temp.add_doc(text) to authenticated;
create function pg_temp.newest(p_type text) returns uuid language sql as $$
  select id from document where type = p_type order by version desc limit 1
$$;
grant execute on function pg_temp.newest(text) to authenticated;

-- ---- owner sets the project up and invites both
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
insert into project (id, name) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Lekki duplex');
select approve_budget('aaaaaaaa-0000-0000-0000-000000000001', (select array_agg(100000::bigint) from stage));
select pg_temp.add_doc(t) from unnest(array['c_of_o', 'survey_plan', 'architectural_drawings', 'structural_drawings', 'building_approval']) t;
insert into invite (project_id, phone, role) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000002', 'contractor'),
  ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000003', 'viewer');
reset role;

-- ---- viewer: sees nothing yet, knows what exists, asks
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000003"}', true);
set local role authenticated;
select is((select count(*)::int from document), 0, 'a viewer sees no paper by default');
select is((select count(*)::int from document_types('aaaaaaaa-0000-0000-0000-000000000001') where not can_see), 5,
  'a viewer knows which papers exist');
select lives_ok($$ select ask_document('aaaaaaaa-0000-0000-0000-000000000001', 'c_of_o') $$, 'a viewer asks to see a paper');
select lives_ok($$ select ask_document('aaaaaaaa-0000-0000-0000-000000000001', 'c_of_o') $$, 'asking twice is harmless');
select is((select count(*)::int from document_request), 1, 'one open request per person and paper');
select throws_ok($$ select ask_document('aaaaaaaa-0000-0000-0000-000000000001', 'no_such_paper') $$, '23514', null,
  'no asking for a paper that is not there');
select throws_ok($$ select share_document('aaaaaaaa-0000-0000-0000-000000000001', 'c_of_o', '00000000-0000-0000-0000-000000000003', true) $$,
  '42501', null, 'only the owner shares');
reset role;

-- ---- owner: hears of the request, shares one land paper
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
select is((select count(*)::int from activity_event where type = 'document_asked'), 1, 'the owner hears of the request');
select lives_ok($$ select share_document('aaaaaaaa-0000-0000-0000-000000000001', 'c_of_o', '00000000-0000-0000-0000-000000000003', true) $$,
  'the owner lets the viewer see one land paper');
select is((select state from document_request), 'granted', 'sharing answers the request');
select throws_ok($$ select share_document('aaaaaaaa-0000-0000-0000-000000000001', 'architectural_drawings', '00000000-0000-0000-0000-000000000002', false) $$,
  '23514', null, 'the contractor keeps the drawings they approve');
select lives_ok($$ select share_document('aaaaaaaa-0000-0000-0000-000000000001', 'building_approval', '00000000-0000-0000-0000-000000000002', false) $$,
  'the owner can hide a permit from the contractor');
insert into storage.objects (bucket_id, name) select 'documents', file_path from document;
reset role;

-- ---- viewer: now sees that paper only, and its notification
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000003"}', true);
set local role authenticated;
select is((select array_agg(type)::text from document), '{c_of_o}', 'the viewer sees the shared paper only');
select is((select count(*)::int from storage.objects where bucket_id = 'documents'), 1, 'and only its file');
select is((select count(*)::int from activity_event where type in ('document_asked', 'document_shared')), 2, 'the viewer sees their request and its answer');
reset role;

-- ---- contractor: decides on drawings
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000002"}', true);
set local role authenticated;
select is((select count(*)::int from document), 2, 'contractor sees the drawings, not the hidden permit');
select is((select array_agg(type)::text from activity_event where type in ('document_asked', 'document_shared')), '{document_shared}',
  'contractor hears the permit was hidden, not the viewer''s request');
select throws_ok($$ select review_document(pg_temp.newest('architectural_drawings'), 'changes', ' ') $$, '23514', null,
  'asking for changes needs a note');
select lives_ok($$ select review_document(pg_temp.newest('structural_drawings'), 'changes', 'Move column C4') $$, 'contractor asks for changes');
select lives_ok($$ select review_document(pg_temp.newest('architectural_drawings'), 'approved', null) $$, 'contractor approves one drawing');
reset role;

select finish();
rollback;
