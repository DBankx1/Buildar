-- Migration 20: a site photo may be for no stage, a general photo of the site (DESIGN UI25).
-- The composite foreign key to stage only checks rows whose stage_id is set, and a photo with no stage
-- can't go into a stage's submission (submission_check counts photos of that stage).
alter table public.evidence alter column stage_id drop not null;
