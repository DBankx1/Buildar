import assert from "node:assert/strict";
import { budgetGlance, checkSuggestion, dealOf, lineState, stageSettled, stepKobo, turnsFor, type BudgetLine } from "./budget-rules.ts";

const line = (more: Partial<BudgetLine> = {}): BudgetLine => ({
  stageId: "s", name: "Foundation", amountKobo: 100, offerKobo: 100, offerBy: "owner", agreedAt: null, questionBy: null,
  notes: [{ by: "owner", kind: "proposed", amountKobo: 100, body: null, at: "t" }], ...more,
});

// whose move
assert.equal(lineState(line(), "owner"), "theirs", "your own amount waits on the other person");
assert.equal(lineState(line(), "tunde"), "yours");
assert.equal(lineState(line({ agreedAt: "t" }), "tunde"), "agreed");
assert.equal(lineState(line({ questionBy: "tunde" }), "owner"), "yours", "a question waits on whoever didn't ask");
assert.equal(lineState(line({ questionBy: "owner", offerBy: "tunde" }), "owner"), "theirs", "after asking, you wait");
assert.equal(lineState(line({ agreedAt: "t", questionBy: "tunde" }), "owner"), "yours", "even on an agreed stage");

// the whole budget
const lines = [line({ agreedAt: "t" }), line({ offerKobo: 150, offerBy: "tunde" }), line()];
const tunde = dealOf(lines, "tunde", false, false);
assert.deepEqual([tunde.agreed, tunde.yours, tunde.theirs], [1, 1, 1]);
assert.equal(tunde.totalKobo, 350, "before the agreement, what's on the table");
assert.equal(tunde.proposedKobo, 300);
assert.equal(dealOf(lines, "tunde", true, true).totalKobo, 300, "after it, the agreed amounts until a change is agreed");
const done = [line({ agreedAt: "t" }), line({ agreedAt: "t" })];

// stage by stage: once the stage being built is agreed, the budget needs nobody, even with later stages open
const staged = [line({ stageId: "s1", agreedAt: "t" }), line({ stageId: "s2" })];
assert.equal(stageSettled(staged, "s1", "tunde"), true);
assert.equal(stageSettled(staged, "s2", "tunde"), false, "the stage being built isn't agreed yet");
assert.equal(stageSettled([line({ stageId: "s1", agreedAt: "t", questionBy: "owner" })], "s1", "tunde"), false, "an open question on it still needs an answer");
assert.equal(stageSettled(staged, null, "tunde"), false, "no stage being built: nothing settled");
assert.equal(turnsFor(done, "owner", false, false), 1, "every stage agreed: the hold is your turn");
assert.equal(turnsFor(done, "owner", false, true), 0, "not once you've held");
assert.equal(turnsFor(lines, "owner", false, false), 1);

// suggestions
assert.equal(checkSuggestion(line(), "tunde", 0, "", false), "noAmount");
assert.equal(checkSuggestion(line(), "tunde", 100, "because of reasons", false), "theirAmount");
assert.equal(checkSuggestion(line({ agreedAt: "t" }), "tunde", 100, "because of reasons", false), "agreedAmount");
assert.equal(checkSuggestion(line(), "tunde", 120, "more", false), "noReason");
assert.equal(checkSuggestion(line(), "owner", 120, "", true), null, "alone, the owner needs no reason");
assert.equal(stepKobo(620_000_000, 5), 651_000_000, "+5% rounds to ₦10,000");

console.log("budget-rules ok");

// the Money tab's card
const none = { mine: false, theirs: false };
assert.deepEqual(budgetGlance([], "owner", "owner", false, false, none).next, { kind: "propose" }, "nothing proposed: the owner's turn");
assert.equal(budgetGlance(lines, "owner", "owner", false, false, none).phase, "proposed", "no contractor yet: nobody's turn");
assert.equal(budgetGlance(lines, "owner", "owner", false, false, none).act, false);
const tundeCard = budgetGlance(lines, "tunde", "contractor", true, false, none);
assert.deepEqual([tundeCard.next, tundeCard.act], [{ kind: "yourStages", n: 1 }, true]);
const viewer = budgetGlance(lines, "vic", "viewer", true, false, none);
assert.deepEqual([viewer.next.kind, viewer.act, viewer.slabs], ["following", false, ["agreed", "theirs", "theirs"]], "a viewer never has a turn");
assert.deepEqual(budgetGlance(done, "owner", "owner", true, false, { mine: false, theirs: true }).next, { kind: "hold", theyHeld: true });
assert.equal(budgetGlance(done, "owner", "owner", true, false, { mine: true, theirs: false }).next.kind, "awaitHold");
const changed = [line({ agreedAt: "t" }), line({ name: "Lintel", offerKobo: 120, offerBy: "tunde" })];
assert.deepEqual(budgetGlance(changed, "owner", "owner", true, true, { mine: true, theirs: true }).next, { kind: "yourChanges", n: 1, stage: "Lintel" });
assert.equal(budgetGlance(changed, "tunde", "contractor", true, true, { mine: true, theirs: true }).next.kind, "theirChanges");
assert.equal(budgetGlance(done, "vic", "viewer", true, true, none).next.kind, "agreed");
