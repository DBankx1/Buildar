import assert from "node:assert/strict";
import { describe, targetOf, toUpdates, type FeedEvent } from "./updates.ts";

const base = { at: "2026-12-16T10:00:00+00:00", projectId: "p1", project: "Lekki duplex", actor: "Kola", actorId: "kola", stage: "Blockwork", payload: {} };
const ev = (id: string, type: string, extra: Partial<FeedEvent> = {}): FeedEvent => ({ ...base, id, type, ...extra });

assert.equal(describe(ev("1", "stage_submitted")), "Kola sent Blockwork for review");
assert.equal(describe(ev("1", "document_asked", { payload: { type: "c_of_o" } })), "Kola asked to see C of O or Governor's Consent");
assert.equal(describe(ev("1", "document_shared", { payload: { type: "Roof quote", allowed: false } })), "Kola kept Roof quote private");
assert.equal(describe(ev("1", "document_reviewed", { payload: { type: "Roof quote", decision: "changes" } })), "Kola asked for changes to Roof quote");
assert.equal(describe(ev("1", "stage_decided", { payload: { outcome: "rejected" } })), "Kola asked for changes to Blockwork");
assert.equal(describe(ev("1", "payment_recorded", { payload: { amount_kobo: 250000000 } })), "Kola recorded a ₦2.5m payment");
assert.equal(describe(ev("1", "budget_alert", { stage: null, payload: { threshold: 80 } })), "The project has used 80% of its budget");
assert.equal(describe(ev("1", "stage_started", { actor: null })), "Someone started Blockwork");
assert.equal(describe(ev("1", "evidence_removed")), "Kola removed a photo of Blockwork");
assert.equal(describe(ev("1", "evidence_removed", { stage: null })), "Kola removed a photo of the site");
assert.equal(describe(ev("1", "member_joined", { payload: { role: "contractor" } })), "A new contractor joined");
assert.equal(describe(ev("1", "unknown_type")), "");
assert.equal(describe(ev("1", "evidence_posted", { stage: null })), "Kola posted a photo of the site");

// three photos in a row merge; a photo of another stage starts a new line; unknown types drop out
const lines = toUpdates([
  ev("a", "evidence_posted"), ev("b", "evidence_posted"), ev("c", "evidence_posted"),
  ev("d", "evidence_posted", { stage: "Lintel" }), ev("e", "unknown_type"), ev("f", "stage_decided", { payload: { outcome: "approved" } }),
]);
assert.deepEqual(lines.map((l) => l.text), ["Kola posted 3 photos of Blockwork", "Kola posted a photo of Lintel", "Kola approved Blockwork"]);
assert.deepEqual(lines.map((l) => l.kind), ["photo", "photo", "stage"]);
assert.equal(lines[2].tone, "approved");

// unread: someone else did it after you last read; your own actions never are
const read = toUpdates([
  ev("n", "stage_submitted", { at: "2026-12-16T10:00:00.5+00:00" }),
  ev("m", "stage_submitted", { at: "2026-12-16T10:00:00.5+00:00", actorId: "me" }),
  ev("o", "stage_submitted", { at: "2026-12-16T10:00:00+00:00" }),
], { me: "me", readAt: "2026-12-16T10:00:00+00:00", roles: {} });
assert.deepEqual(read.map((l) => l.unread), [true, false, false]);
assert.equal(toUpdates([ev("p", "stage_submitted")], { me: "me", readAt: null, roles: {} })[0].unread, true, "never read: all unread");

// each update leads to the screen that shows it
const owner = { me: "me", readAt: null, roles: { p1: "owner" } };
const viewer = { me: "me", readAt: null, roles: { p1: "viewer" } };
assert.deepEqual(targetOf(ev("1", "document_added", { payload: { type: "c_of_o", version: 2 } })),
  { pathname: "/project/[id]/document", params: { id: "p1", type: "c_of_o" } }, "a new paper opens that paper");
assert.equal(describe(ev("1", "document_added", { payload: { type: "c_of_o", version: 2 } })), "Kola added version 2 of C of O or Governor's Consent");
assert.equal(targetOf(ev("1", "document_shared", { payload: { type: "c_of_o", allowed: false } })).pathname, "/project/[id]", "a refusal opens the tab, not a locked paper");
assert.deepEqual(targetOf(ev("1", "document_asked")), { pathname: "/project/[id]", params: { id: "p1", tab: "documents" } }, "a request opens where it is answered");
assert.equal(targetOf(ev("1", "stage_submitted"), owner).pathname, "/project/[id]/review", "the owner goes straight to the review");
assert.equal(targetOf(ev("1", "stage_submitted"), viewer).pathname, "/project/[id]", "others see the stage instead");
assert.equal(targetOf(ev("1", "stage_submitted", { actorId: "me" }), owner).pathname, "/project/[id]", "never your own submission to review");
assert.deepEqual(targetOf(ev("1", "budget_alert")), { pathname: "/project/[id]", params: { id: "p1", tab: "money" } });
assert.deepEqual(targetOf(ev("1", "member_joined")), { pathname: "/team" });
const suggested = ev("1", "budget_note", { stage: "Roofing", payload: { kind: "suggested", amount_kobo: 590_000_000, stage_id: "s9" } });
assert.equal(describe(suggested), "Kola suggested ₦5.9m for Roofing");
assert.deepEqual(targetOf(suggested), { pathname: "/project/[id]/budget", params: { id: "p1", stage: "s9" } }, "a budget update opens that stage");
assert.equal(describe(ev("1", "budget_agreed", { payload: { both: true, total_kobo: 4_640_000_000 } })), "The budget is agreed by both: ₦46.4m");
assert.equal(lines[0].target.pathname, "/project/[id]", "merged photo lines lead somewhere too");
// the owner hears when the site is marked, and the line opens the map
const pinned = ev("1", "site_pinned", { payload: { from_address_m: 140, moved: false } });
assert.equal(describe(pinned), "Kola marked the site, 140 m from the address");
assert.equal(describe(ev("1", "site_pinned", { payload: { from_address_m: 60, moved: true } })), "Kola moved the site pin");
assert.deepEqual(targetOf(pinned), { pathname: "/project/[id]/site", params: { id: "p1" } });
assert.equal(toUpdates([pinned])[0].kind, "site");
console.log("updates ok");
