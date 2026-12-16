# Buildar — Data Model (MVP)

_Status: agreed 2026-12-15. Scope: lean MVP (PRODUCT.md D37). Postgres on Supabase, synced to devices with PowerSync._

## Conventions
- **IDs:** UUIDs generated on the device, so offline retries never create duplicates.
- **Money:** `bigint` kobo, NGN only.
- **Time:** every row has `created_at` set by the **server**. Evidence also keeps `captured_at` from the device (PRODUCT D33).
- **Append-only tables** (no UPDATE/DELETE policy): evidence, submission, decision, checklist_result, expense, payment, activity_event. Corrections are new rows.
- **Nothing is hard-deleted.** Projects with evidence can only be made inactive; members who leave keep their history (DM11).

## Entities

```
user ─┬─ membership ── project ─┬─ stage ─┬─ evidence ──(optional tag)── checklist_item
      │   (role, perms,         │         ├─ submission ── decision
      │    ended_at)            │         ├─ checklist_item ── checklist_result
      │                         │         ├─ issue
      │                         │         └─ expense
      │                         ├─ payment
      │                         ├─ document
      │                         ├─ invite
      └─────────────────────────┴─ activity_event
```

| Table | Key fields | Notes |
|---|---|---|
| user | id, phone, name | Phone + OTP login |
| project | id, owner_id, name, site_lat, site_lng, status (active/inactive) | Exactly one owner (DM4) |
| membership | user_id, project_id, role, can_see_money, can_see_documents, ended_at | One role per person per project |
| invite | project_id, phone, role, invited_by, expires_at, accepted_at, cancelled_at | Sent by SMS; matched on signup (DM18) |
| stage | project_id, name, position, status, planned_start, planned_end | Status machine in DM2; dates optional (DM17); budget lives in money tables (DM23) |
| evidence | project_id, stage_id, author_id, media_path, original_path, kind (photo/video), lat, lng, accuracy_m, captured_at, distance_m, checklist_item_id?, note | GPS required; distance set by server (DM28) |
| submission | stage_id, submitted_by, evidence_ids[], note | One per submit attempt |
| decision | project_id, submission_id (unique), decided_by, outcome (approved/rejected), reason, evidence_id? | Reason required on reject; optional photo it points at |
| checklist_item | project_id, stage_id, label, position | Copied from `default_stage` at project creation |
| checklist_result | project_id, checklist_item_id, result (pass/fail/na), note, evidence_id, recorded_by | Fail requires note (photo from migration 3); creates issue (migration 4) |
| default_stage | position, name, checklist[] | Server-only template data (12 stages) |
| issue | project_id, stage_id, raised_by, title, description, status, checklist_result_id? | Flow in DM6; status server-set (DM30) |
| issue_update | project_id, issue_id, action (resolve/close/reopen), note, evidence_id, author_id | Append-only; drives issue status (DM30) |
| stage_budget | stage_id, project_id, amount_kobo | Owner edits; money-visible only |
| expense | project_id, stage_id, amount_kobo, category, description?, receipt_evidence_id?, recorded_by, reverses_id?, reason? | Contractor only; DM7, DM8, DM20 |
| payment | project_id, stage_id?, amount_kobo, paid_to, note, recorded_by, contractor_status (pending/confirmed/disputed), dispute_reason, responded_at, reverses_id?, reason? | Owner records; paid contractor answers once (PRODUCT D34) |
| budget_alert | project_id, stage_id? (null = project), threshold (80/100), spent_kobo, budget_kobo | Server-written (DM9) |
| document | project_id, type, version, file_path, uploaded_by | Owner/contractor upload; version set by server (DM19, DM32) |
| document_view | document_id, viewer_id, viewed_at | Written by `log_document_view()`; owner reads it (DM32) |
| activity_event | project_id, actor_id, type, subject_id, payload, is_money | Written by DB triggers only (DM12, DM33) |

## Decisions

**DM1 — Stage = milestone.** One concept, called "stage" everywhere. No separate milestone or task layer in MVP.

**DM2 — Stage status.** `not_started → in_progress → submitted → approved`; reject returns to `in_progress`. Approved is final — later problems are raised as issues against the stage.

**DM3 — Diary vs submission.** Evidence can be posted to a stage any time (site diary). A **submission** bundles chosen evidence + checklist results for sign-off; the owner's **decision** approves or rejects (with reason). Each resubmission is a new row.

**DM4 — One owner per project.** The owner pays and approves. Co-owners join as viewers. Multiple owners is post-MVP if pilots ask.

**DM5 — Checklists.** Template items are copied into the project. Results are pass / fail / n.a.; a fail needs a photo and note and auto-creates an issue. Re-checks add new results. Filled by contractor or surveyor.

**DM6 — Issues.** `open → resolved` (contractor, with evidence) `→ closed` (owner); owner can reopen. Anyone except viewers can raise one. Open issues **warn** on the approval screen but do not block approval.

**DM7 — Money.** Budget = planned per stage. Expense = contractor spend on a stage (optional receipt photo). Payment = owner → contractor, confirmed/disputed by the contractor. Dashboard shows **planned vs spent** (expenses vs budget) and **unaccounted money** (payments − expenses).

**DM8 — Corrections by reversal.** Expenses and payments are never edited; a reversal row references the original with who and why.

**DM9 — Budget alerts.** Fixed thresholds: stage expenses at 80% and 100% of stage budget; project total at 80%.

**DM10 — Visibility.**

| | Stages & evidence | Money | Documents |
|---|---|---|---|
| Owner | ✓ | ✓ | ✓ |
| Contractor | ✓ | ✓ | ✓ |
| Surveyor | ✓ | grant | grant |
| Viewer | ✓ | grant | grant |

"grant" = owner turns on `can_see_money` / `can_see_documents` for that member. Enforced with row-level security.

**DM11 — People leave, history stays.** A replaced contractor's membership gets `ended_at` and loses access; their records remain credited to them. Projects with evidence cannot be deleted, only made inactive.

**DM12 — Activity feed.** One `activity_event` table filled by DB triggers; drives recent activity, notifications and the audit trail.

**DM13 — Media.** Photos compressed on device (~1600 px) and the original photo kept. Videos max 60 s, stored at 720p only (the 720p file is the original).

**DM14 — Evidence tagging.** Evidence can optionally be tagged to a checklist item to show progress inside a stage. Real tasks (assignees, due dates) are post-MVP if pilot contractors ask.

**DM15 — Tags, not tasks.** Confirms DM14: no task layer in MVP.

**DM16 — Overall progress.** Sum of budgets of **approved** stages ÷ total budget. If budgets are missing, fall back to approved stages ÷ total stages.

**DM17 — Schedule.** Optional `planned_start` / `planned_end` per stage. A stage not approved by `planned_end` shows "N days behind". No Gantt chart.

**DM18 — Invites.** Owner invites by phone + role. Existing account → added immediately; otherwise the invite waits and is auto-accepted on signup with that number. Invites are sent by **SMS via Termii**, expire after 14 days, and can be cancelled by the owner.

**DM19 — Document versions.** Re-uploading a document type creates a new version; older versions stay in its history.

**DM20 — Expense categories.** Fixed: materials, labour, equipment, transport, professional fees, other. Optional free-text description.

**DM21 — Naira only.** No USD display in MVP; add an approximate "≈ $" view if pilot owners ask.

**DM22 — Only the contractor submits.** Contractor submits stages for approval. Everyone except viewers can post diary evidence; surveyors do checklists and notes.

**DM23 — Budgets are money.** Stage budgets live in the money tables, not on `stage`, so members without money access never see them (DM10). The template's "suggested budget %" (PRODUCT D10) is dropped until projects have a total budget.

**DM24 — Documents is not a stage.** Documents have their own table (migration 6) and are shown first in the app; they do not go through submit/approve.

**DM25 — project_id on every child row.** Child tables repeat `project_id` so offline sync can filter by project without joins. A composite foreign key `(parent_id, project_id)` stops rows being attached to the wrong project.

**DM26 — Stage status is server-only.** Clients cannot write `status`; `start_stage()` and the migration 3 submit/decide functions change it, and a trigger enforces DM2's allowed transitions.

**DM27 — Server columns are not client-writable.** Inserts use column-level grants that leave out `created_at` and `distance_m`, so clients cannot forge server time or distance (D33).

**DM28 — Evidence files.** Private storage bucket `evidence`, path `<project_id>/<evidence_id>/<file>`, 50 MB limit, images and mp4/mov only. Members read; owner, contractor and surveyor upload; nobody overwrites or deletes. `distance_m` is computed from the project's pinned site (null until the site is pinned).

**DM29 — One open submission per stage.** Submitting needs the stage `in_progress` and evidence from that stage, and moves it to `submitted`. Each submission is decided once; approve → `approved` (final), reject → `in_progress`.

**DM30 — Issue status changes through issue_update.** Clients never edit `issue.status`. Each change is an append-only `issue_update` row: contractor `resolve` (open → resolved, evidence required), owner `close` (resolved → closed), owner `reopen` (resolved/closed → open, note required). A failed checklist result opens an issue automatically, titled with the checklist item. The "open issues" warning on the approval screen (DM6) is a plain count query in the app.

**DM31 — Money rules.**
- Only the contractor records expenses; only the owner records payments, and only to someone who is (or was) a contractor on the project.
- A reversal is a new row with `reverses_id` and a reason; the server copies the original and negates its amount. One reversal per row; reversals cannot be reversed.
- The paid contractor answers a payment once: `confirmed`, or `disputed` with a reason. Reversals also wait for the contractor's answer.
- Budget alerts fire once per threshold (stage 80/100 %, project 80 %); raising a budget does not re-arm them.
- **Unaccounted money = confirmed payments − expenses** (pending and disputed payments are shown separately). The app computes the dashboard sums; there are no database views.

**DM32 — Documents.** Owner and contractor upload; surveyor/viewer see documents only when granted (DM10). `type` is free text (the app suggests the five D15 types). Re-uploading a type adds the next version; older versions stay. Private `documents` bucket (PDF and images, 50 MB), path `<project_id>/<document_id>/<file>`. The view log is filled by `log_document_view()`, which the app calls before opening a file — a shortcut: storage downloads themselves are not logged. Upgrade to an Edge Function that logs and returns a signed URL if the log must be airtight.

**DM33 — Activity events.** One shared trigger function logs: `member_joined`, `member_left`, `stage_started`, `stage_submitted`, `stage_decided` (payload.outcome), `evidence_posted` (payload.distance_m), `issue_opened`, `issue_updated` (payload.action), and money events `expense_recorded`, `payment_recorded`, `payment_answered` (payload.contractor_status), `budget_alert`. The payload is the source row, so an event is exactly as visible as its source table: money events need money access; removed members see nothing. Documents are not logged here (they have their own view log). Notifications will read from this table.

**DM34 — Owner details (migration 8).** Owners give their details once, before their first project. City and country (`GB`, `CA`, `US`, `EU`, `NG`) go on `profile`, because teammates see them on the team card. Email (required), occupation and date of birth (both optional) go in `profile_private`, which only its owner can read or write. Co-members can read whole `profile` rows, so private details can't live there. Invited people are never asked. First sign-up with no invite means owner; the role comes from the invite matched to the phone number (DM18), never from the link.

**DM35 — Site address and site pin are separate.** The owner picks `project.address` from Google suggestions; `address_lat`/`address_lng` are Google's point, used only for the map preview. The contractor sets `site_lat`/`site_lng`, the exact pin, from the plot on their first visit. DM28 distances use only that pin, so evidence is never measured against Google's guess. Google is called through the `places` Edge Function (secret `GOOGLE_MAPS_API_KEY`, signed-in callers only), so the key never ships in the app.

## Open
None. Build order and SQL schema come next.
