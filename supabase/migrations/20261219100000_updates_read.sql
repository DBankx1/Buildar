-- Migration 12: read and unread updates (DM38).
-- Each person has one "read up to" time. An update is unread when someone else caused it after that time.
-- Counting runs as the caller, so it sees exactly the events the Updates tab can show (row-level security).

create table public.updates_read (
  user_id uuid primary key references public.profile (id) on delete cascade,
  read_at timestamptz not null
);
alter table public.updates_read enable row level security;
create policy updates_read_select on public.updates_read for select to authenticated using (user_id = auth.uid());
-- Only mark_updates_read() writes, so the time can only move forward.
revoke insert, update, delete on public.updates_read from anon, authenticated;

-- Unread updates for the caller, counted as the feed shows them: photos one person posted of one stage make one line.
-- With no row yet, everything others did counts.
create function public.unread_updates() returns integer
language sql stable security invoker set search_path = '' as $$
  select count(distinct case when e.type = 'evidence_posted'
    then concat_ws(':', e.project_id, e.actor_id, e.payload ->> 'stage_id') else e.id::text end)::int
  from public.activity_event e
  where e.actor_id is distinct from auth.uid()
    and e.created_at > coalesce((select read_at from public.updates_read where user_id = auth.uid()), '-infinity');
$$;

-- Marks updates read up to `p_at`: the newest event the person was shown, so one that lands meanwhile stays unread.
-- Never later than now, and never earlier than what is already read.
create function public.mark_updates_read(p_at timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  insert into public.updates_read (user_id, read_at) values (auth.uid(), least(p_at, now()))
  on conflict (user_id) do update set read_at = greatest(public.updates_read.read_at, excluded.read_at);
end $$;

revoke execute on function public.unread_updates(), public.mark_updates_read(timestamptz) from public, anon;
grant execute on function public.unread_updates(), public.mark_updates_read(timestamptz) to authenticated;

-- New events reach open apps at once. Realtime applies the same select policy, so nobody hears of an event they can't see.
alter publication supabase_realtime add table public.activity_event;
