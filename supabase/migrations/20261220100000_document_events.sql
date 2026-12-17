-- Migration 13: adding a paper is an update, and document updates follow document access (DM39).

-- A new paper or a new version of one. The payload is the document row, so it carries `type` and `version`.
create trigger activity_document_added after insert on public.document
  for each row execute function public.log_activity('document_added');

-- An update about a paper shows only to people who can open that paper, so every update leads somewhere.
-- Asks and answers keep their own rule: the person they are for, and the owner.
drop policy activity_event_select on public.activity_event;
create policy activity_event_select on public.activity_event for select to authenticated
  using (public.is_member(project_id) and (not is_money or public.can_see_money(project_id))
    and (for_user is null or for_user = auth.uid() or public.role_in(project_id) = 'owner')
    and (type not in ('document_added', 'document_reviewed') or public.can_see_document(project_id, payload ->> 'type')));
