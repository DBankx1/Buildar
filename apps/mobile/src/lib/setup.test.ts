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
assert.ok(
  ready.ownerDone,
  "owner's part done once budget and needed papers are in",
);
assert.equal(
  ready.states.drawings,
  "added",
  "drawings wait for a contractor to be asked",
);
assert.equal(
  ready.done,
  3,
  "a proposed budget is not done until both agree to it",
);
assert.equal(ready.next, undefined);
assert.ok(!ready.complete);
assert.equal(
  setupStatus(facts(owner, { budgetApproved: true, contractorAsked: true }))
    .states.drawings,
  "waiting",
);

assert.equal(
  setupStatus(facts(owner, { budgetApproved: true, contractorAsked: true }))
    .states.budget,
  "waiting",
  "the budget waits on the contractor too",
);
assert.ok(
  !setupStatus(
    facts(owner, {
      budgetApproved: true,
      contractorAsked: true,
      drawingsApproved: true,
    }),
  ).complete,
  "and setup waits for it",
);
const finished = setupStatus(
  facts(owner, {
    budgetApproved: true,
    budgetAgreed: true,
    contractorAsked: true,
    drawingsApproved: true,
  }),
);
assert.ok(finished.complete);
assert.equal(finished.done, 5);
assert.ok(
  setupStatus(facts([], { drawingsApproved: true, budgetAgreed: true }))
    .complete,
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
