-- Migration 22: each person's avatar colour, picked at random when their profile is made and kept, so they look the
-- same on every screen (DESIGN UI26). Existing people get one each too (a volatile default is worked out per row).
-- A profile photo comes later and will sit over this colour.
alter table public.profile add column avatar_colour text not null
  default (array['purple', 'orange', 'green', 'grey'])[1 + floor(random() * 4)::int]
  check (avatar_colour in ('purple', 'orange', 'green', 'grey'));
