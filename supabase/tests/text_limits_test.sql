-- Upper limits on typed text (migration 19). Run: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

insert into auth.users (id, phone) values ('00000000-0000-0000-0000-000000000001', '2348000000001');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;

select lives_ok($$ insert into project (id, name) values ('aaaaaaaa-0000-0000-0000-000000000001', repeat('a', 80)) $$,
  'a project name of 80 characters saves');
select throws_ok($$ insert into project (name) values (repeat('a', 81)) $$, '23514', null, 'a longer project name is refused');
select throws_ok($$ update profile set name = repeat('a', 81) where id = auth.uid() $$, '23514', null, 'a name over 80 characters is refused');
select throws_ok($$ insert into document (project_id, type, file_path) values ('aaaaaaaa-0000-0000-0000-000000000001', repeat('a', 81),
  'aaaaaaaa-0000-0000-0000-000000000001/' || gen_random_uuid() || '/f.pdf') $$, '23514', null, 'a paper name over 80 characters is refused');
reset role;
select throws_ok($$ insert into decision (project_id, submission_id, outcome, reason, decided_by)
  values ('aaaaaaaa-0000-0000-0000-000000000001', gen_random_uuid(), 'rejected', repeat('a', 1001), '00000000-0000-0000-0000-000000000001') $$,
  '23514', null, 'a reason over 1000 characters is refused');

select * from finish();
rollback;
