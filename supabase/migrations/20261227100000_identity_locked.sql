-- Migration 21: a person's name, country and date of birth confirm who they are on a project, so once set they
-- can't be changed from the app (DESIGN UI26). Support corrects them as the service role, which these let through.
-- The phone number is the sign-in, already outside what people can update.
create or replace function public.profile_identity_locked() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' and (
       (old.name is not null and new.name is distinct from old.name)
    or (old.country is not null and new.country is distinct from old.country)) then
    raise exception 'name and country can''t be changed once set' using errcode = '42501';
  end if;
  return new;
end $$;

create or replace function public.dob_locked() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' and old.date_of_birth is not null and new.date_of_birth is distinct from old.date_of_birth then
    raise exception 'date of birth can''t be changed once set' using errcode = '42501';
  end if;
  return new;
end $$;

create trigger profile_identity_locked before update on public.profile
  for each row execute function public.profile_identity_locked();
create trigger profile_private_dob_locked before update on public.profile_private
  for each row execute function public.dob_locked();
