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
| project | id, owner_organization_id, created_by, name, site_lat, site_lng, status (active/inactive) | Owned by an organisation; exactly one owner member (DM4, DM41) |
| membership | user_id, project_id, role, organization_id, can_see_money, can_see_documents, ended_at | One role per person per project; organization_id null when here as themselves (DM41) |
| organization | id, name, type (personal/company), created_by | One personal workspace per person (DM41) |
| organization_member | organization_id, user_id, role (owner/admin/member), ended_at | Belonging to a company grants no project data (DM41) |
| project_organization | project_id, organization_id, capacities[], status, invited_by, ended_at | One live row per company per project (DM41) |
| invite | project_id, phone, role, invited_by, expires_at, accepted_at, cancelled_at | Sent by SMS; matched on signup (DM18) |
| stage | project_id, name, position, status, planned_start, planned_end | Status machine in DM2; dates optional (DM17); budget lives in money tables (DM23) |
| evidence | project_id, stage_id? (DM45), author_id, media_path, original_path, kind (photo/video), lat, lng, accuracy_m, captured_at, distance_m, checklist_item_id?, note | GPS required; distance set by server (DM28) |
| submission | stage_id, submitted_by, evidence_ids[], note | One per submit attempt |
| decision | project_id, submission_id (unique), decided_by, outcome (approved/rejected), reason, evidence_id? | Reason required on reject; optional photo it points at |
| checklist_item | project_id, stage_id, label, position | Copied from `default_stage` at project creation |
| checklist_result | project_id, checklist_item_id, result (pass/fail/na), note, evidence_id, recorded_by | Fail requires note (photo from migration 3); creates issue (migration 4) |
| default_stage | position, name, checklist[] | Server-only template data (12 stages) |
| issue | project_id, stage_id, raised_by, title, description, status, checklist_result_id? | Flow in DM6; status server-set (DM30) |
| issue_update | project_id, issue_id, action (resolve/close/reopen), note, evidence_id, author_id | Append-only; drives issue status (DM30) |
| stage_budget | stage_id, project_id, amount_kobo, offer_kobo, offer_by, agreed_at, question_by | Written only by the budget agreement functions (DM40); money-visible only |
| budget_note | project_id, stage_id, author_id, kind, amount_kobo, body | What was said about each stage's amount; written only by the functions (DM40) |
| expense | project_id, stage_id, amount_kobo, category, description?, receipt_evidence_id?, recorded_by, reverses_id?, reason? | Contractor only; DM7, DM8, DM20 |
| payment | project_id, stage_id?, amount_kobo, paid_to, note, recorded_by, contractor_status (pending/confirmed/disputed), dispute_reason, responded_at, reverses_id?, reason? | Owner records; paid contractor answers once (PRODUCT D34) |
| budget_alert | project_id, stage_id? (null = project), threshold (80/100), spent_kobo, budget_kobo | Server-written (DM9) |
| document | project_id, type, version, file_path, uploaded_by | Owner/contractor upload; version set by server (DM19, DM32) |
| document_view | document_id, viewer_id, viewed_at | Written by `log_document_view()`; owner reads it (DM32) |
| activity_event | project_id, actor_id, type, subject_id, payload, is_money | Written by DB triggers only (DM12, DM33) |
| updates_read | user_id, read_at | One "read up to" time per person; written only by `mark_updates_read` (DM38) |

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

**DM13 — Media.** Each photo is stored twice: the original, untouched, as evidence (`original_path`, `photo.jpg`), and a WebP copy made on the phone at upload (1080 px wide, quality 0.7; `media_path`, `photo.webp`) for lists and cards. The photo viewer opens the original, and Save to Photos saves it. If the copy can't be made, `media_path` is the original and `original_path` is null, as for photos taken before Dec 2026. Videos max 60 s, stored at 720p only (the 720p file is the original).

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

**DM36 — Project setup (migration 10).** `project.budget_approved_at` and `project.drawings_approved_at`, each set only through an RPC: `approve_budget(project, amounts)` (owner, once, one amount per stage in position order) and `approve_drawings(project)` (contractor, once the owner's part is done). `document_section(type)` maps a type to ownership, survey, drawings, permits or other. `owner_setup_done(project)` is true when the budget is approved, an ownership paper exists, and survey_plan, architectural_drawings, structural_drawings and building_approval exist; a trigger refuses contractor invites until then. Ownership and survey papers are private to the owner by default, and drawings and permits follow DM10; DM37 adds per-person sharing. Projects that already had a contractor were backfilled as set up. `src/features/setup/utils/setup.ts` mirrors these rules; change both together.

**DM37 — Document sharing and reviews (migration 11).** `document_access(project, type, user, allowed)` overrides a section's default for one person, by paper type, so it carries across versions; `can_see_document` = owner, else contractor on drawings, else the override, else not private and `can_see_documents`. `document_types(project)` lists every type with `can_see`, so locked papers show by name. `document_request` (asked, granted, declined; one open request per person and type) is written by `ask_document` and answered by `share_document` (owner only; refused for the owner, non-members, and the contractor on drawings). `document_review` holds one decision per document version (approved, rejected, changes; changes needs a note), written by `review_document` (contractor, drawings, newest version only); `approve_drawings` also records approvals, and projects approved before this migration were backfilled. `activity_event.for_user` marks an event for one person: only they and the owner read it (`document_asked`, `document_shared`). The documents bucket also takes DWG, DXF, Word and Excel files.

**DM38 — Read and unread updates (migration 12).** One `updates_read.read_at` per person, not a row per event: an update is unread when someone else caused it after that time. `unread_updates()` counts as the caller, so row-level security limits it to what their Updates tab can show, and photos one person posted of one stage count once, as the feed merges them. `mark_updates_read(at)` takes the newest event the person was shown, never moves back and never passes now, so an event that lands while the feed loads stays unread. `activity_event` is in the `supabase_realtime` publication; realtime applies the same select policy, and the app recounts on each insert and when it returns to the front. Updates never shows a person what they did themselves: the feed reads `updates_feed()` (migration 18), the events someone else or the system caused, and `unread_updates()` counts from the same function, so the list and the badge always agree.

**DM39 — Document updates (migration 13).** Adding a paper, or a new version of one, logs `document_added` with the document row as payload (`type`, `version`). An update about a paper (`document_added`, `document_reviewed`) is visible only to people who can open that paper (`can_see_document`), so a viewer never hears of a private paper, and every update leads somewhere the reader can open. Asks and answers keep their `for_user` rule.

**DM40 — The budget agreement (migration 14).** `stage_budget.amount_kobo` is the amount in force (agreed, or the proposal before the first agreement); `offer_kobo` and `offer_by` are what's on the table and who put it there; `agreed_at` is null while a different amount waits; `question_by` marks an open question. `budget_note` keeps the history (`proposed`, `suggested`, `agreed`, `asked`, `answered`). `approve_budget` is the owner's proposal; `agree_budget_stage`, `suggest_budget_amount` (reason of 8+ characters once a contractor is on the project) and `ask_about_budget` work for the owner and the contractor only; `agree_budget` records each person's hold on `project.budget_owner_agreed_at` / `budget_contractor_agreed_at` and sets `budget_agreed_at` when both have. Direct inserts and updates on `stage_budget` are revoked. Notes other than proposals log `budget_note` events and each hold logs `budget_agreed`, both money events. Projects already building were backfilled as agreed.

**DM41 — Organisations (stage 1 built in migration 15).** Stage 1: the three tables, a personal workspace for every person, `project.owner_organization_id` and `created_by` in place of `owner_id`, `membership.organization_id` checked by a trigger, one owner member *at a time*, and read-only RLS for companies. Stage 2 adds the company functions with their screens: create a company, change roles, invite and accept a company, assign people, leave, suspend (which then also has to cut access in `role_in`), transfer, and copying the company name into activity entries. Authority checks keep going through `role_in()`; only the project insert policy and the transfer function read `owner_organization_id`.
- **Tables.** `organization` (personal workspace or company), `organization_member` (person in a company, with `owner`/`admin`/`member` and `ended_at`), and `project_organization`: one row per company per project, holding its lifecycle (`invited`/`active`/`suspended`/`ended`) and `capacities text[]` checked against the allowed list (client, construction company, surveyor, consultant, supplier, other). Capacities are labels and grant nothing; they get their own table only if one ever needs its own permissions or dates.
- **Ownership.** `project.owner_organization_id` replaces `owner_id`; every person gets a personal workspace, so people and companies own projects the same way. The person-level `owner` role stays one accountable approver (DM4); others from the owning company join as viewers with grants. Several owners is a later step if pilots ask.
- **Two permission layers.** Belonging to a company never grants project data. An `owner`/`admin` of an active participating company can add or end project memberships for its own members only, through a security-definer function, and never above the role its company was given; adding themselves is allowed and logged.
- **On whose behalf.** `membership.organization_id` is nullable: NULL means the person joined as themselves. When set, the company must be an active participant and the person an active member of it.
- **Invites.** `invite` stays person to project, unchanged. A company is invited by a `project_organization` row with status `invited`, which an admin of that company accepts; accepting gives no one access until the admin assigns people.
- **Transfer.** The owning company's admin offers the project to another company and an admin there accepts, each through a function; the offer can be cancelled until then. On acceptance `owner_organization_id` moves, the new company names its `owner` member, the old owner membership ends, and the old company's row ends unless it stays in another capacity. Logged as an update.
- **A company leaves or is suspended.** Leaving ends every membership held on its behalf; people there as themselves stay. The owning company can't leave without transferring first. Suspending cuts those people's access without ending their memberships.
- **A person leaves a company.** Their memberships on its behalf end. If one was the project's `owner` member, the company still owns the project and its admins are asked to name a new owner; approvals wait until then.
- **Running a company.** Several owners and admins are allowed; the role-changing function keeps at least one active owner.
- **Personal workspace.** Exactly one per person, created with the profile, with that person as its only member; never shown in the UI, never turned into a company.
- **History.** Data tables keep crediting the person; membership history (company, joined, left) says on whose behalf. Activity entries copy the company's name at the time.
- **Who sees a company.** Its name and logo: its own members and the members of projects it takes part in. Its member list: its own members only. Read through a security-definer helper so company and project policies never depend on each other in a loop.

**DM42 — Read access that scales (migration 16).** Read policies check `project_id in (select my_projects())` (or `my_money_projects()` for money), which Postgres works out once per query, instead of calling `is_member()` for every row it scans; the rules are the same. New tables follow this form, and policies write `(select auth.uid())`. Every lookup the app or a policy makes by a column other than the key has an index: stage, checklist item and result, evidence, budget note and invite by project or parent, membership by person, document by file path (the storage read policy), and live invites by phone (sign-up). `unread_updates()` counts only the person's projects. Measured with 10k projects, 120k stages and 1M activity entries: the Updates tab went from 53 s to under 0.5 s, the review checklist from 26 s to under 1 ms.

**DM43 — The site pin (migration 17).** Only `pin_site(project, lat, lng)` sets `site_lat`/`site_lng`: the contractor alone, within 500 m of `address_lat`/`address_lng` when the project has them (older projects take any pin). Each call logs `site_pinned` with `lat`, `lng`, `from_address_m` and `moved`, visible to every member, so the owner hears of it and of every later move. Evidence can't be inserted until the site is pinned, since a photo with no pin has no distance (D26, UI14). The 500 m is mirrored in `src/features/site/utils/site-geo.ts` (`LIMIT_M`), which keeps the pin a metre inside it.

**DM44 — Text limits (migration 19).** Every column people type into has an upper length the database enforces, matching the app's fields: names and paper names 80 characters, issue titles and checklist labels 200, organisation names 120, notes and reasons 1000. Added `not valid`, so rows saved before are untouched and every new or changed row is checked.

**DM45 — Photos for no stage (migration 20).** `evidence.stage_id` may be null: a general photo of the site (DESIGN UI25). The composite key to `stage` still checks any stage that is set, and a photo with no stage can't be part of a stage's submission. Its `evidence_posted` line in Updates reads "posted a photo of the site".

**DM47 — Removing a site photo (migration 23).** The person who took a photo can remove it while they are still on the project: `remove_evidence()` sets `evidence.removed_at`, and the select policy then hides the photo from everyone. Nothing is deleted: the row and both files stay for the audit trail, and Updates gets an `evidence_removed` line. A photo used as proof (in a submission, a decision, a checklist result, an issue update or an expense receipt) can't be removed. `can_remove_evidence()` tells the app whether to show Remove.

**DM46 — Identity set once (migration 21).** Once set, `profile.name`, `profile.country` and `profile_private.date_of_birth` can't be changed by the person (before-update triggers, `42501`); support corrects them as the service role. The phone is the sign-in and was never updatable (DESIGN UI26).

**DM47 — Avatar colour (migration 22).** `profile.avatar_colour` is one of purple, orange, green or grey, picked at random when the profile is made (existing people got one each) and not updatable by the person, so everyone looks the same on every screen. A profile photo will come later and sit over it (DESIGN UI26).

```mermaid
erDiagram
  profile ||--o{ organization_member : "belongs to"
  organization ||--o{ organization_member : has
  profile ||--|| organization : "personal workspace"
  organization ||--o{ project : owns
  organization ||--o{ project_organization : "takes part"
  project ||--o{ project_organization : "has companies"
  profile ||--o{ membership : "is on"
  project ||--o{ membership : "has people"
  organization |o--o{ membership : "on behalf of"
  project ||--o{ stage : has
  project ||--o{ invite : has
```

## Open
None. Build order and SQL schema come next.
