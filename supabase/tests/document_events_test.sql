-- Document updates (migration 13: DM39). Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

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
create function pg_temp.added(p_type text) returns int language sql as $$
  select count(*)::int from activity_event where type = 'document_added' and payload ->> 'type' = p_type
$$;
grant execute on function pg_temp.added(text) to authenticated;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
insert into project (id, name) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Lekki duplex');
select approve_budget('aaaaaaaa-0000-0000-0000-000000000001', (select array_agg(100000::bigint) from stage));
select pg_temp.add_doc(t) from unnest(array['c_of_o', 'survey_plan', 'architectural_drawings', 'structural_drawings', 'building_approval']) t;
insert into invite (project_id, phone, role) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000002', 'contractor'),
  ('aaaaaaaa-0000-0000-0000-000000000001', '2348000000003', 'viewer');
select pg_temp.add_doc('architectural_drawings');
select is((select (payload ->> 'version')::int from activity_event where type = 'document_added' and payload ->> 'type' = 'architectural_drawings'
  order by created_at desc, (payload ->> 'version')::int desc limit 1), 2, 'a new version is an update that names its version');
select is(pg_temp.added('c_of_o'), 1, 'the owner sees every paper being added');
reset role;

-- ---- contractor: drawings yes, the land title no
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000002"}', true);
set local role authenticated;
select is(pg_temp.added('architectural_drawings'), 2, 'the contractor sees drawings being added');
select is(pg_temp.added('c_of_o'), 0, 'the contractor does not hear of a private paper');
reset role;

-- ---- viewer: nothing until the owner shares, then the paper's updates
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000003"}', true);
set local role authenticated;
select is((select count(*)::int from activity_event where type = 'document_added'), 0, 'a viewer hears of no paper they cannot open');
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
select share_document('aaaaaaaa-0000-0000-0000-000000000001', 'c_of_o', '00000000-0000-0000-0000-000000000003', true);
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000003"}', true);
set local role authenticated;
select is(pg_temp.added('c_of_o'), 1, 'once shared, the paper''s updates show');
select is((select count(*)::int from activity_event where type = 'document_shared'), 1, 'the viewer still hears the owner''s answer');
reset role;

select * from finish();
rollback;
