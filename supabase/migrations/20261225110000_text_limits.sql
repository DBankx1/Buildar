-- Migration 19: upper limits on the text people type, so the database enforces what the app's forms allow.
-- NOT VALID: rows already saved are left alone; every new or changed row is checked.

alter table public.profile add constraint profile_name_length check (char_length(name) <= 80) not valid;
alter table public.project add constraint project_name_length check (char_length(name) <= 80) not valid;
alter table public.document add constraint document_type_length check (char_length(type) <= 80) not valid;
alter table public.stage add constraint stage_name_length check (char_length(name) <= 80) not valid;
alter table public.checklist_item add constraint checklist_item_label_length check (char_length(label) <= 200) not valid;
alter table public.issue add constraint issue_title_length check (char_length(title) <= 200) not valid;
alter table public.organization add constraint organization_name_length check (char_length(name) <= 120) not valid;

-- Notes and reasons: the same 1000 characters as document_review.note and budget_note.body.
alter table public.checklist_result add constraint checklist_result_note_length check (char_length(note) <= 1000) not valid;
alter table public.evidence add constraint evidence_note_length check (char_length(note) <= 1000) not valid;
alter table public.submission add constraint submission_note_length check (char_length(note) <= 1000) not valid;
alter table public.decision add constraint decision_reason_length check (char_length(reason) <= 1000) not valid;
alter table public.issue add constraint issue_description_length check (char_length(description) <= 1000) not valid;
alter table public.issue_update add constraint issue_update_note_length check (char_length(note) <= 1000) not valid;
alter table public.expense add constraint expense_text_length
  check (char_length(description) <= 1000 and char_length(reason) <= 1000) not valid;
alter table public.payment add constraint payment_text_length
  check (char_length(note) <= 1000 and char_length(reason) <= 1000 and char_length(dispute_reason) <= 1000) not valid;
