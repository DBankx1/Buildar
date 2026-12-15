-- Documents (migration 6: D17, DM19). Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

-- owner (1), contractor (2), surveyor (3), viewer (4)
insert into auth.users (id, phone) values
  ('00000000-0000-0000-0000-000000000001', '2348000000001'),
  ('00000000-0000-0000-0000-000000000002', '2348000000002'),
  ('00000000-0000-0000-0000-000000000003', '2348000000003'),
  ('00000000-0000-0000-0000-000000000004', '2348000000004');

-- ---- owner uploads the survey plan
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
insert into project (id, name) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Lekki duplex');
insert into invite (project_id, phone, role) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000002', 'contractor'),
  ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000003', 'surveyor'),
  ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000004', 'viewer');

insert into document (id, project_id, type, file_path) values
  ('dddddddd-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'approved_drawings',
   'aaaaaaaa-0000-0000-0000-000000000001/dddddddd-0000-0000-0000-000000000001/drawings-v1.pdf');
select is((select version from document), 1, 'first upload of a type is version 1');
select throws_ok($$ insert into document (project_id, type, file_path, version)
  values ('aaaaaaaa-0000-0000-0000-000000000001', 'survey_plan', 'x', 7) $$, '42501', null, 'version cannot be set by the client');
reset role;

-- ---- contractor uploads revised drawings
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000002"}', true);
set local role authenticated;
insert into document (id, project_id, type, file_path) values
  ('dddddddd-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 'approved_drawings',
   'aaaaaaaa-0000-0000-0000-000000000001/dddddddd-0000-0000-0000-000000000002/drawings-v2.pdf');
select is((select max(version) from document where type = 'approved_drawings'), 2, 're-upload adds version 2');
select is((select count(*)::int from document), 2, 'older versions are kept');
select throws_ok($$ update document set type = 'other' $$, '42501', null, 'documents are append-only');
select lives_ok($$ select log_document_view('dddddddd-0000-0000-0000-000000000002') $$, 'contractor opens a document');
select is((select count(*)::int from document_view), 0, 'contractor cannot read the view log');
select lives_ok($$ insert into storage.objects (bucket_id, name)
  values ('documents', 'aaaaaaaa-0000-0000-0000-000000000001/dddddddd-0000-0000-0000-000000000009/a.pdf') $$,
  'contractor uploads a file to the documents bucket');
reset role;

-- ---- surveyor: no access until granted
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000003"}', true);
set local role authenticated;
select is((select count(*)::int from document), 0, 'surveyor cannot see documents by default');
select throws_ok($$ select log_document_view('dddddddd-0000-0000-0000-000000000001') $$, '42501', null,
  'surveyor cannot open a document by default');
select throws_ok($$ insert into storage.objects (bucket_id, name)
  values ('documents', 'aaaaaaaa-0000-0000-0000-000000000001/dddddddd-0000-0000-0000-000000000008/a.pdf') $$,
  '42501', null, 'surveyor cannot upload documents');
reset role;

update membership set can_see_documents = true where user_id = '00000000-0000-0000-0000-000000000003';
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000003"}', true);
set local role authenticated;
select is((select count(*)::int from document), 2, 'surveyor sees documents once granted');
select log_document_view('dddddddd-0000-0000-0000-000000000001');
reset role;

-- ---- owner reads the view log
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
select is((select count(*)::int from document_view), 2, 'owner sees every view');
select is((select count(*)::int from document_view where viewer_id = '00000000-0000-0000-0000-000000000003'), 1,
  'the log records who opened it');
reset role;

select * from finish();
rollback;
