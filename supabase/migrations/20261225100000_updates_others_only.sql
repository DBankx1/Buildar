-- Migration 18: Updates shows only what other people did (DM38).
-- One home for the rule, so the feed and its unread count can never disagree.
-- Runs as the caller, so row-level security still decides which events exist at all.

create function public.updates_feed() returns setof public.activity_event
language sql stable security invoker set search_path = '' as $$
  select * from public.activity_event e where e.actor_id is distinct from auth.uid();
$$;

create or replace function public.unread_updates() returns integer
language sql stable security invoker set search_path = '' as $$
  select count(distinct case when e.type = 'evidence_posted'
    then concat_ws(':', e.project_id, e.actor_id, e.payload ->> 'stage_id') else e.id::text end)::int
  from public.updates_feed() e
  where e.created_at > coalesce((select read_at from public.updates_read where user_id = auth.uid()), '-infinity');
$$;

revoke execute on function public.updates_feed() from public, anon;
grant execute on function public.updates_feed() to authenticated;
