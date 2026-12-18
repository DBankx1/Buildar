# Buildar — Product Brief

<!-- impeccable:product-schema 1 -->

_Status: MVP scope agreed 2026-12-15 (after strategy handoff). Next: validate, then build per the 90-day plan._

Where a later decision changes an earlier one, the earlier one is marked _Superseded_ or _Deferred_.

## One-liner
A project management app for the Nigerian construction pipeline — developers, site surveyors, contractors and builders — that everyone can trust to show where a build stands.

## Goals (from founder)
1. **Milestone visibility** — anyone involved can easily see which stage the building is at.
2. **Resource alerts** — flag when materials/funds are running out before work stalls.
3. **Less communication time** — fewer calls, site visits and WhatsApp chases to get status.
4. **Save money** — catch problems with the building early, before they become expensive rework.

## Platform

android

The Expo app on Android is the MVP's main surface (D5). The Next.js owner dashboard is web and iOS comes later from the same code; give each its own record when design work starts on them.

## Users (initial list)
- Developers
- Site surveyors
- Contractors
- Builders

The design persona is the **absentee owner** (D1, D30): a person paying for a build in another city or abroad, who needs to know where it stands and whether to release the next payment. Contractors, surveyors and viewers join because the owner invites them (D8).

## Positioning
**Proof an owner can trust from far away.** A WhatsApp group or a generic project tool can show photos, but it can't show that they were taken on site and on that day. In Buildar:
- evidence is captured in-app only, stamped with GPS and server time (D2, D26, D33)
- a stage counts only once the owner approves it (D2)
- payments are confirmed by both sides (D34)

Budget alerts and stage checklists support this edge; they are not the edge.

## Operating Context
- **Owners today:** they follow builds through WhatsApp photos, phone calls, relatives sent to the site, and occasional trips home. They often check in from another time zone.
- **Contractors and surveyors on site:** cheap Android phones, bright sunlight, poor or costly data, and dusty hands. The app must work offline and catch up later (D13).
- **Money:** paid outside the app, by bank transfer, in naira or dollars (D3, D14).
- **Sign-in:** phone number and SMS code, with no email (D8).

## Evidence on Hand
- 3 interviews with real-estate financiers and builders (D29), all positive. No owner interviews yet.
- `docs/Buildar-MVP-Concept.pdf`: the concept and field-research document.
- Logo kit in `docs/logo/`.
- None of the following exist yet: testimonials, pilot results, customer logos, usage numbers, competitor research. Don't invent them.

## Product Principles
1. **Proof over claims.** Every status the owner sees traces back to evidence or an approval, never to someone's word.
2. **The owner decides.** Nothing moves forward, and no money is marked as paid, without the owner's action and the contractor's confirmation.
3. **Built for the site, not the office.** It must work offline, on cheap phones, in sunlight, in plain English.
4. **Flag, don't block.** Suspicious evidence (far from the site, late upload) is shown to the owner rather than refused (D26, D33).
5. **Lean first.** Keep to the D37 scope until paying pilots prove demand (D28).

## Accessibility & Inclusion
WCAG 2.2 AA plus site needs:
- 4.5:1 contrast for text
- 48 dp touch targets
- layouts that hold at large system font sizes
- plain English for second-language readers (DESIGN UI16)
- readable in bright sunlight

## Decisions

### D1 — Primary customer: the paying property owner
Especially owners who are not on site (including diaspora). Contractors/builders/surveyors join because the owner's project requires it.

### D2 — Trust model: evidence + approval
- Milestone updates require photos/video **captured in-app** (no gallery uploads), stamped with **GPS location and timestamp**.
- A milestone only counts as complete after the **client approves** it.

### D3 — Money: track payments only (v1)
Record what was paid, to whom, against which milestone. No funds flow through Buildar in v1. Escrow / payment-on-approval (Paystack/Flutterwave) is a later feature.

### D4 — Resources: budget + materials, kept simple
_Partly deferred by D37: budget part is MVP; materials part is post-MVP._

- Each milestone has a budget; spend is tracked against it.
- Materials delivered and used are recorded.
- Alert when remaining budget or material stock falls below a threshold.

### D5 — Platforms
- **Android app, offline-first** (low/expensive data, poor signal on site).
- **Simple web dashboard** for clients and developers.
- iOS later.

### D6 — Business model: per-project subscription
Monthly fee per active project, paid by the client/developer. Priced in NGN, with a USD option for diaspora clients.

### D7 — Catching issues: stage checklists (v1)
Built-in inspection checklists per construction stage, completed by builder/surveyor. A failed item becomes an **issue** visible to the client. Paid professional inspections are a possible later revenue line; automated photo/AI defect detection is out of scope.

### D8 — Project setup & roles
Owner creates the project and invites members by phone number. Login is phone number + OTP (no email required).

| Role | Can do |
|---|---|
| Owner | Approve/reject milestones, see everything, invite members |
| Contractor / site manager | Post updates, log materials & spend, complete checklists |
| Surveyor | Complete checklists, add notes; cannot approve |
| Viewer | Read-only (family, lender, etc.) |

A developer with several projects is simply the owner of each.

### D9 — Milestone rejection
Rejection requires a reason (optionally pinned to a specific photo). Milestone returns to "in progress" for redo/resubmit. Every submit/reject cycle is kept in an append-only history — the dispute record.

### D10 — Stage templates
- Ships with a **default Nigerian residential template**: site clearing → setting out → foundation → DPC → blockwork to lintel → lintel → blockwork to roof → decking/slab → roofing → plastering → electrical/plumbing → finishing. Each stage has pre-filled checklist items and suggested budget %.
- Owner can rename, add, remove and reorder stages per project.
- Default template includes a **Documents** stage before building starts (see D35).
- **Post-MVP:** users can build and save their own reusable templates.

### D11 — Notifications
_Deferred by D37: MVP uses push + in-app only; WhatsApp is post-MVP._

Push notifications + **WhatsApp** for key events only (milestone submitted/approved/rejected, low budget/stock alert, new issue), deep-linking into the app. No SMS.

### D12 — Materials logging
_Deferred by D37: post-MVP._

- A delivery requires an in-app photo of the goods or waybill (GPS + timestamp, same as D2).
- Usage is logged against a milestone.
- Stock = delivered − used. Alert when stock falls below the next milestone's requirement.

### D13 — Offline sync
Evidence (photos, logs, checklist results, approvals) is **append-only** — never edited or deleted; corrections are new entries. Plain fields (names, descriptions) use last-write-wins.

### D14 — Language & currency
English only in v1, with all strings externalised for later Pidgin/Yoruba/Hausa/Igbo. Amounts entered in NGN; owner dashboard can display a USD equivalent.
_USD display deferred by DATA_MODEL DM21: naira only in MVP._

### D15 — Document list (stage renamed "Documents", see D35)
Document checklist, each marked required/optional per project:
- Land title (C of O / Governor's Consent / deed of assignment)
- Survey plan
- Building approval / permit
- Contractor agreement (incl. payment schedule)
- Approved drawings

Users can add any additional document types.

### D16 — Legal stage is a soft gate
_Superseded by D35: no badge; "I agree" is post-MVP._

Construction can start before the legal stage is complete, but the project shows a **"legal incomplete"** badge to all members. The contractor agreement still needs both owner and contractor to tap **"I agree"** in-app (records who/when; not a legal e-signature).

### D17 — Document access
Visible to owner and contractor by default; owner can grant access to surveyor/viewers. Files encrypted at rest; every view is logged. Ownership and survey papers start private to the owner; the owner shares each one person by person (D41).

### D18 — Owner dashboard home (one screen, in this order)
1. Current stage + overall % complete
2. Latest geo/time-stamped photos
3. Items awaiting the owner's approval
4. Budget: spent vs planned (overall and current stage)
5. Budget alerts (stock alerts return with materials, post-MVP)
6. Open issues

Goal: understandable in 30 seconds.

### D19 — MVP scope
See [MVP scope & roadmap](#mvp-scope--roadmap) below.

### D20 — Project completion
_Deferred by D37: archive is post-MVP (no pilot project finishes within 90 days)._

When the final milestone is approved the project becomes a **read-only archive** (full history kept as proof for resale, insurance, future repairs). Billing drops from the monthly project fee to a **small storage fee**.

### D21 — Launch success metrics
- Milestones approved per project per month (real usage)
- Owner retention past month 3 (still paying)

### D22 — Data protection (Nigeria Data Protection Act)
v1 includes consent at signup, a clear privacy policy, and hosting with a provider that can demonstrate compliance. Applies to phone numbers, location data and documents.

### D23 — Pricing (starting points, to be tested)
- Active project: ₦25,000/month or $20/month (diaspora)
- Archive storage: ₦2,000/month or ₦15,000/year
- First month free
- Only the owner pays; contractors, surveyors and viewers are free.

### D24 — First users: open
_Superseded by D30._

### D25 — Tech stack
- **Mobile:** React Native (Expo), Android first, iOS later from the same codebase
- **Web dashboard:** Next.js
- **Backend language:** TypeScript end to end (app, dashboard, server code). Business rules in Postgres SQL (RLS, triggers); server logic (webhooks, alerts, billing) in Supabase Edge Functions. If a standalone server is ever needed: Node.js + Hono.
- **Backend:** Supabase (Postgres + Auth + Storage + Edge Functions) — see [Backend choice](#backend-choice)
- **Offline sync:** PowerSync (on-device SQLite ↔ Postgres)
- **OTP SMS:** Termii (via Supabase's custom SMS hook)
- **Notifications:** Expo push in MVP; WhatsApp Cloud API post-MVP
- **Billing:** Paystack payment links (manual) in MVP; Paystack subscriptions post-MVP

Confirmed in D36: the handoff's .NET / AWS / Hangfire stack is rejected for a solo TypeScript developer.

### D26 — GPS distance check
Each project has a pinned site location. Evidence captured more than ~200 m from it is **flagged, not blocked** — the owner sees e.g. "taken 3.2 km from site".

### D27 — Builder: solo founder, TypeScript
The founder builds the MVP alone and is strongest in TypeScript. Stack choices favour speed for one developer over scale.

### D28 — Ambition: profitable SaaS first
Target a bootstrapped, profitable business (₦2–5m/month) first, keeping pan-African/venture scale as an option. No fundraising or scale work until paying pilot projects prove demand.

### D29 — Validation (in progress)
3 interviews done so far (real-estate financiers and builders) — all positive about the idea. Go/no-go bar: skipped for now (open question).

### D30 — Design persona: the absentee owner
Design for the owner who is **not on site** (diaspora or another city). Interview mostly diaspora owners, plus local owners and developers for contrast. Marketing focus decided after interviews. Replaces D24.

### D31 — Trust stays two layers in MVP
MVP keeps D2: **evidence** (contractor) + **approval** (owner). Independent professional **verification** is a post-MVP feature.

### D32 — No Buildar-arranged inspections in MVP
Owners can invite their own surveyor/engineer (existing role). "Buildar Verified" paid inspections may come later.

### D33 — Server time is authoritative
Each piece of evidence stores device capture time **and** server receipt time. The original file is always kept unmodified. A large gap between the two (e.g. >48 h not explained by offline queueing) is flagged to the owner.

### D34 — Contractors confirm payments
Contractors can **confirm or dispute** each payment the owner records, making payment records two-sided proof. Contractors also see the full approval history for their own protection.

### D35 — Documents, not legal verification
The "Legal" stage is renamed **Documents**. The app shows: _"Buildar stores documents; it does not verify title or authenticity."_ MVP keeps upload + access control (D17). The "legal incomplete" badge is dropped; in-app "I agree" moves to post-MVP.

### D36 — Stack confirmed
Keep D25 (Expo, Next.js, Supabase, PowerSync, TypeScript Edge Functions). Reliability needs from the handoff are met inside it: offline upload queue with retries, client-generated IDs to stop duplicates, server-authoritative approvals, append-only audit history.

### D37 — Lean MVP (replaces the D19 list)
Built around the handoff's six capabilities. Materials/stock, WhatsApp, archive, in-app billing and "I agree" move to post-MVP. Goal 2 ("resources running out") is covered by **budget alerts only** in MVP. Full list in [MVP scope & roadmap](#mvp-scope--roadmap).

### D38 — Pilot pricing: discounted, paid from day one
Pilot owners pay a discounted price (around ₦10,000/month per project) collected manually via Paystack payment links. Contractors, surveyors and viewers stay free. Full price (D23) from commercial launch.

### D39 — 90-day plan (from 2026-12-15)
| Dates | Phase | Output |
|---|---|---|
| 15–30 Dec 2026 | Validate | Finish interviews (target: owners, mostly diaspora, home for December; contractors; surveyors). Secure pilot projects. |
| 31 Dec – 29 Jan 2027 | Build | Lean MVP (D37). If behind, cut the web dashboard down before slipping the pilot. |
| 30 Jan – 18 Feb 2027 | Pilot | Real sites; watch contractor usage, offline sync, engagement (D21). |
| 19 Feb – 15 Mar 2027 | Launch | Paid subscriptions, referral partnerships, testimonials. |

### D40 — Project setup before building
A new project is "set up" before stages begin. The owner does their part first: propose a budget (one total, split across the stages by suggested shares, each line editable, hold to propose; D42) and add papers in four sections: ownership and land title (at least one), survey and site records (survey plan needed), technical drawings (architectural and structural needed) and permits (building plan approval needed). The owner decides which file fits which section; Buildar does not check them (D35). Only then can they invite the contractor, whose one setup job is to mark the exact site (DATA_MODEL DM43). Setup is finished once four things are in: the budget proposed, the needed papers added, the contractor invited and the site marked. Until then the project card says "Set up project" (or "Almost set up" once only the contractor's part is left) instead of "Up to date". Budgets are never set in stone, so agreeing the budget (D42) is not part of setup, and neither is the contractor's approval of the drawings (or asking for changes, D41): both carry on after setup and show where open work always shows, as notes at the top of Overview, in the home banner, the bell and the card's count for whoever has to act, and as a quiet "checking your drawings" note for the owner while they wait. (Changed Dec 2026: setup used to wait for both.)

### D41 — Documents tab
Papers are grouped by section. Each section has a default audience (ownership and survey: only the owner; drawings: the contractor always; permits and others: the contractor and members allowed to see documents), and the owner can switch each paper on or off for each team member, except the contractor on drawings. Anyone who can't see a paper sees it locked, with its name, and can ask once; the owner is told (bell, home banner, tab badge, Updates) and answers yes or not now, and the asker is told the answer. The owner sees who opened each paper and how often. Owner and contractor can add a paper (named freely or picked from the setup list) and replace one with a new version; the contractor only in drawings, permits and other. Every new version of a drawing waits for the contractor, who holds to approve, holds to reject, or asks for changes with a note; the decision can't be taken back. The viewer follows the file: a PDF opens in the in-app browser, a photo opens full screen to pinch, drag and double-tap, and any other file (CAD, sheets) offers "Open in another app" and Download.

### D42 — The budget is an agreement
The owner proposes an amount for each stage; the contractor answers each one. Either person can agree the other's amount with one tap, suggest another amount (up or down, always with a reason, helped by ±5/10% steps and reason chips), or ask a question the other answers. A stage is agreed when one says yes to the other's amount. Once every stage is agreed, both hold to agree the whole budget, and setup's budget step is done. Suggesting a new amount before then undoes any hold already given. The budget is never set in stone: afterwards either person can suggest a change to a stage, and the agreed amount stays in force until the other agrees the change (no new holds). Every move is an update for the other person, and their turns count on the home banner, the bell, Notifications and Overview. Before a contractor joins, the owner reshapes the proposal freely without reasons. Viewers who can see money follow it but can't act. The two can agree it stage by stage or all at once: once the stage being built has an agreed budget, nothing about the budget waits on anyone, so no note, badge or "needs you" shows for it until the next stage starts unagreed (or a question is asked on the current one). (Added Dec 2026.)

## Backend choice

| Option | Fit for Buildar | Verdict |
|---|---|---|
| **Supabase + PowerSync** | Relational Postgres suits budgets/materials/milestones; row-level security maps to the 4 roles; storage for photos; triggers can enforce append-only evidence; PowerSync gives proper offline-first sync on Android. Open source, can self-host later. | **Recommended** |
| Firebase (Firestore) | Offline built in and easy, but NoSQL makes budget/stock maths and reporting awkward; strong Google lock-in; costs climb with reads. | Runner-up |
| Custom Node/NestJS + Postgres | Full control, but you build auth, storage, permissions and sync yourself — months of work before features. | Later, if ever |
| Convex / Amplify | Fine tools, weaker offline-first story for flaky networks. | No |

Things to watch with the recommended stack:
- **Photo storage is the main cost.** Compress on device before upload; move media to Cloudflare R2 later if egress gets expensive.
- **Data residency (NDPA):** confirm the hosting region and cross-border transfer safeguards before launch.
- **Append-only evidence** is enforced in the database (no UPDATE/DELETE policies on evidence tables), not just in the app.

## MVP scope & roadmap

Tick items as they ship.

### MVP (v1) — lean scope (D37)
- [ ] Phone number + OTP login; NDPA consent + privacy policy
- [ ] Project setup, invites by phone (sent by SMS), roles (Owner / Contractor / Surveyor / Viewer)
- [ ] Default Nigerian residential template, editable per project
- [ ] Documents stage: upload, custom document types, role-based access + view log, "not verified" notice
- [ ] Stage evidence: in-app photo/video, GPS, device + server time, originals kept
- [ ] Pinned site location; flag evidence taken >200 m away or with a large time gap
- [ ] Submit → owner approve/reject with reason; append-only history
- [ ] Stage checklists; failed items become issues tracked to resolution
- [ ] Budget per stage, expenses, payments; contractor confirms/disputes payments; budget alerts
- [ ] Offline-first Android app (queued uploads, retries, no duplicates)
- [ ] Owner web dashboard (D18)
- [ ] Push + in-app notifications

**MVP deployed:** ☐ _(date: ____)_

### Post-MVP (planned)
- [ ] Materials: deliveries with photo evidence, usage per stage, stock alerts (D12)
- [ ] WhatsApp notifications (D11)
- [ ] Project completion → read-only archive + storage fee (D20)
- [ ] In-app subscription billing (Paystack)
- [ ] In-app "I agree" on contractor agreement
- [ ] Contractor shareable progress reports
- [ ] USD ("≈ $") display for diaspora owners
- [ ] Tasks inside stages (if pilot contractors ask)
- [ ] Multiple owners per project
- [ ] Independent professional verification layer (evidence → verification → approval)
- [ ] "Buildar Verified" — Buildar-arranged paid inspections
- [ ] Custom reusable templates (users build and save their own)
- [ ] Escrow / pay-on-approval via Paystack or Flutterwave
- [ ] iOS app
- [ ] Local languages: Pidgin, Yoruba, Hausa, Igbo
- [ ] Bookable professional inspections (revenue line)
- [ ] Reports / PDF exports (progress reports, archive export)
- [ ] SMS fallback for notifications

### Explicitly out of scope (for now)
- AI / automated photo defect detection

See [DATA_MODEL.md](DATA_MODEL.md) for the agreed data model.

## Open questions
- Go/no-go bar for starting the build (skipped for now)
- Competitor research (not done yet)
- Marketing focus — decide after interviews (D30)
- Final hosting region for NDPA compliance
