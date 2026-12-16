import assert from "node:assert/strict";
import { describe, toUpdates, type FeedEvent } from "./updates.ts";

const base = { at: "2026-12-16T10:00:00Z", projectId: "p1", project: "Lekki duplex", actor: "Kola", stage: "Blockwork", payload: {} };
const ev = (id: string, type: string, extra: Partial<FeedEvent> = {}): FeedEvent => ({ ...base, id, type, ...extra });

assert.equal(describe(ev("1", "stage_submitted")), "Kola sent Blockwork for review");
assert.equal(describe(ev("1", "stage_decided", { payload: { outcome: "rejected" } })), "Kola asked for changes to Blockwork");
assert.equal(describe(ev("1", "payment_recorded", { payload: { amount_kobo: 250000000 } })), "Kola recorded a ₦2.5m payment");
assert.equal(describe(ev("1", "budget_alert", { stage: null, payload: { threshold: 80 } })), "The project has used 80% of its budget");
assert.equal(describe(ev("1", "stage_started", { actor: null })), "Someone started Blockwork");
assert.equal(describe(ev("1", "member_joined", { payload: { role: "contractor" } })), "A new contractor joined");
assert.equal(describe(ev("1", "unknown_type")), "");

// three photos in a row merge; a photo of another stage starts a new line; unknown types drop out
const lines = toUpdates([
  ev("a", "evidence_posted"), ev("b", "evidence_posted"), ev("c", "evidence_posted"),
  ev("d", "evidence_posted", { stage: "Lintel" }), ev("e", "unknown_type"), ev("f", "stage_decided", { payload: { outcome: "approved" } }),
]);
assert.deepEqual(lines.map((l) => l.text), ["Kola posted 3 photos of Blockwork", "Kola posted a photo of Lintel", "Kola approved Blockwork"]);
assert.deepEqual(lines.map((l) => l.kind), ["photo", "photo", "stage"]);
assert.equal(lines[2].tone, "approved");
console.log("updates ok");
