import assert from "node:assert/strict";
import {
  koboFrom,
  nairaDigits,
  sectionDone,
  setupStatus,
  splitBudget,
} from "./setup.ts";

const facts = (
  types: string[],
  more: Partial<Parameters<typeof setupStatus>[0]> = {},
) => ({
  budgetApproved: false,
  budgetAgreed: false,
  drawingsApproved: false,
  contractorAsked: false,
  sitePinned: false,
  types: new Set(types),
  ...more,
});

// sections
assert.ok(
  !sectionDone("ownership", new Set()),
  "ownership needs at least one paper",
);
assert.ok(
  sectionDone("ownership", new Set(["deed_of_assignment"])),
  "any one ownership paper is enough",
);
assert.ok(
  !sectionDone("survey", new Set(["soil_test"])),
  "an optional paper doesn't stand in for a needed one",
);
assert.ok(
  !sectionDone("drawings", new Set(["architectural_drawings"])),
  "both needed drawings",
);
assert.ok(sectionDone("permits", new Set(["building_approval"])));

// status
const owner = [
  "c_of_o",
  "survey_plan",
  "architectural_drawings",
  "structural_drawings",
  "building_approval",
];
const fresh = setupStatus(facts([]));
assert.equal(fresh.next, "budget");
assert.equal(fresh.done, 0);
assert.ok(!fresh.ownerDone);

const ready = setupStatus(facts(owner, { budgetApproved: true }));
assert.ok(ready.ownerDone, "owner's part done once budget and needed papers are in");
assert.equal(ready.done, 5, "a proposed budget is enough: it is negotiated as the build goes");
assert.equal(ready.next, undefined);
assert.ok(!ready.complete, "not set up until the contractor is invited and marks the site");
assert.ok(!setupStatus(facts(owner, { budgetApproved: true, contractorAsked: true })).complete, "the site still has to be marked");
assert.ok(!setupStatus(facts(owner, { budgetApproved: true, sitePinned: true })).complete, "and a contractor invited");
assert.ok(!setupStatus(facts(owner.slice(1), { budgetApproved: true, contractorAsked: true, sitePinned: true })).complete, "and every needed paper in");
const finished = setupStatus(facts(owner, { budgetApproved: true, contractorAsked: true, sitePinned: true }));
assert.ok(finished.complete, "set up without the budget agreed or the drawings approved: those stay open as notes");
assert.ok(
  setupStatus(facts([], { drawingsApproved: true, budgetAgreed: true })).complete,
  "projects set up before setup existed count as complete",
);

// budget split
const names = [
  "Site clearing",
  "Setting out",
  "Foundation",
  "DPC",
  "Blockwork to lintel",
  "Lintel",
  "Blockwork to roof",
  "Decking / slab",
  "Roofing",
  "Plastering",
  "Electrical and plumbing",
  "Finishing",
];
const lines = splitBudget(4_800_000_000, names);
assert.equal(
  lines.reduce((a, b) => a + b, 0),
  4_800_000_000,
  "lines add up to the total",
);
assert.equal(lines[2], 576_000_000, "foundation gets 12%");
assert.equal(
  splitBudget(1_234_567_800, names).reduce((a, b) => a + b, 0),
  1_234_567_800,
  "rounding lands on the last stage",
);
assert.equal(
  splitBudget(100_000_000, ["Gatehouse", "Gatehouse"])[0],
  50_000_000,
  "unknown stages share evenly",
);
assert.deepEqual(splitBudget(100, []), []);

// money typed into fields
assert.equal(koboFrom("₦48,000,000"), 4_800_000_000);
assert.equal(koboFrom(""), 0);
assert.equal(nairaDigits(4_800_000_000), "48,000,000");

console.log("setup ok");
