-- Migration 17: the contractor marks the exact site (DM35, DM43).
-- The owner's address point is Google's guess; the contractor moves the pin onto the plot, within 500 m of it.
-- Photos are measured from this pin (D26), so none can be posted until it is set.
-- The 500 m limit is mirrored in apps/mobile/src/features/site/utils/site-geo.ts (LIMIT_M): change both.

-- Only pin_site() sets the site from now on, so every change is checked and logged.
revoke update (site_lat, site_lng) on public.project from authenticated;

create function public.pin_site(p_project uuid, p_lat float8, p_lng float8) returns void
language plpgsql security definer set search_path = '' as $$
declare
  p public.project;
  v_from float8;
begin
  if public.role_in(p_project) is distinct from 'contractor' then
    raise exception 'only the contractor marks the site' using errcode = '42501';
  end if;
  if p_lat is null or p_lng is null or abs(p_lat) > 90 or abs(p_lng) > 180 then
    raise exception 'give a point on the map' using errcode = '22023';
  end if;
  select * into p from public.project where id = p_project;
  -- Projects made before the address step have no point to measure from, so they take any pin.
  if p.address_lat is not null then
    v_from := public.distance_m(p.address_lat, p.address_lng, p_lat, p_lng);
    if v_from > 500 then
      raise exception 'the site must be within 500 m of the owner''s address' using errcode = '23514';
    end if;
  end if;
  update public.project set site_lat = p_lat, site_lng = p_lng where id = p_project;
  insert into public.activity_event (project_id, actor_id, type, subject_id, payload)
  values (p_project, auth.uid(), 'site_pinned', p_project,
    jsonb_build_object('lat', p_lat, 'lng', p_lng, 'from_address_m', round(v_from), 'moved', p.site_lat is not null));
end $$;

revoke execute on function public.pin_site(uuid, float8, float8) from public, anon;
grant execute on function public.pin_site(uuid, float8, float8) to authenticated;

-- A photo with no site to measure from can't show "On site" or how far away it was taken (UI14).
create or replace function public.set_evidence_distance() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select public.distance_m(p.site_lat, p.site_lng, new.lat, new.lng) into new.distance_m
  from public.project p where p.id = new.project_id;
  if new.distance_m is null then
    raise exception 'mark the site on the map before posting photos' using errcode = '23514';
  end if;
  return new;
end $$;
