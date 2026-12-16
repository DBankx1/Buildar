-- Owner details and the site address (DM34, DM35).
-- Team members can read each other's profile rows, so private details live in their own table.

alter table public.profile
  add column country text check (country in ('GB', 'CA', 'US', 'EU', 'NG')),  -- sets pricing currency (PRODUCT D6)
  add column city text check (length(trim(city)) between 1 and 80);            -- shown to the team: "Owner, lives in London"

create table public.profile_private (
  id uuid primary key default auth.uid() references public.profile (id),
  email text check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  occupation text check (length(trim(occupation)) between 1 and 80),
  date_of_birth date check (date_of_birth between '1900-01-01' and current_date),
  updated_at timestamptz not null default now()
);

-- The address the owner picked from Google suggestions, and where Google puts it.
-- site_lat / site_lng stay the exact pin the contractor sets on site; distance checks use only that (DM28).
alter table public.project
  add column address text check (length(trim(address)) between 1 and 200),
  add column address_lat double precision check (address_lat between -90 and 90),
  add column address_lng double precision check (address_lng between -180 and 180);

alter table public.profile_private enable row level security;
revoke all on public.profile_private from anon, authenticated;
grant select, insert on public.profile_private to authenticated;
-- id is in the list because supabase-js upsert updates every sent column; the policy keeps it your own.
grant update (id, email, occupation, date_of_birth, updated_at) on public.profile_private to authenticated;
grant update (country, city) on public.profile to authenticated;
grant update (address, address_lat, address_lng) on public.project to authenticated;

create policy profile_private_select on public.profile_private for select to authenticated using (id = auth.uid());
create policy profile_private_insert on public.profile_private for insert to authenticated with check (id = auth.uid());
create policy profile_private_update on public.profile_private for update to authenticated using (id = auth.uid());
