-- Migration 23: the person who took a site photo can remove it (DATA_MODEL DM47).
-- Nothing is hard-deleted: the row and its files stay for the audit trail, and removed_at hides the photo from
-- everyone. A photo used as proof (a submission, a decision, a checklist result, an issue update or a receipt)
-- can never be removed. Mirrored in the app's photo viewer, which asks can_remove_evidence: change both.

alter table public.evidence add column removed_at timestamptz;

-- Removed photos are hidden from every list. Removal goes through remove_evidence only (no UPDATE grant).
alter policy evidence_select on public.evidence
  using (project_id in (select public.my_projects()) and removed_at is null);

create function public.can_remove_evidence(p_evidence uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.evidence e
    where e.id = p_evidence and e.author_id = auth.uid() and e.removed_at is null
      and e.project_id in (select public.my_projects())
      and not exists (select 1 from public.submission s where p_evidence = any (s.evidence_ids))
      and not exists (select 1 from public.decision d where d.evidence_id = p_evidence)
      and not exists (select 1 from public.checklist_result c where c.evidence_id = p_evidence)
      and not exists (select 1 from public.issue_update i where i.evidence_id = p_evidence)
      and not exists (select 1 from public.expense x where x.receipt_evidence_id = p_evidence)
  )
$$;

create function public.remove_evidence(p_evidence uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.can_remove_evidence(p_evidence) then
    raise exception 'only the person who took this photo can remove it, and not once it is used as proof'
      using errcode = '42501';
  end if;
  update public.evidence set removed_at = now() where id = p_evidence;
end $$;

revoke execute on function public.can_remove_evidence(uuid), public.remove_evidence(uuid) from public, anon;
grant execute on function public.can_remove_evidence(uuid), public.remove_evidence(uuid) to authenticated;

-- The team hears of it, so a photo never vanishes without a trace (DM33).
create trigger activity_evidence_removed after update of removed_at on public.evidence
  for each row when (old.removed_at is null and new.removed_at is not null)
  execute function public.log_activity('evidence_removed');
