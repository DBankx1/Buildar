import assert from "node:assert/strict";
import { canReplace, formatOf, reviewState, sectionOf, sees } from "./document-rules.ts";

// sections
assert.equal(sectionOf("c_of_o"), "ownership");
assert.equal(sectionOf("structural_drawings"), "drawings");
assert.equal(sectionOf("Borehole quote"), "other", "a named paper goes to Other");

// who sees
assert.ok(sees("ownership", "owner", false), "the owner sees everything");
assert.ok(!sees("ownership", "contractor", true), "land papers are private by default");
assert.ok(sees("survey", "viewer", false, true), "unless the owner shares one");
assert.ok(sees("drawings", "contractor", false, false), "the contractor keeps the drawings they approve");
assert.ok(!sees("permits", "contractor", false, false), "the owner can hide a permit");
assert.ok(sees("permits", "contractor", false), "the contractor sees permits by default");
assert.ok(!sees("permits", "viewer", false), "a viewer sees nothing by default");
assert.ok(sees("other", "surveyor", true), "unless they may see all papers");

// replacing
assert.ok(canReplace("survey", "owner"));
assert.ok(!canReplace("survey", "contractor"));
assert.ok(canReplace("drawings", "contractor"));
assert.ok(!canReplace("other", "viewer"));

// reviews
assert.equal(reviewState("permits", 1, []), null, "only drawings are reviewed");
assert.equal(reviewState("drawings", 2, [{ version: 1, decision: "changes" }]), "waiting", "a new version waits again");
assert.equal(reviewState("drawings", 2, [{ version: 2, decision: "approved" }]), "approved");

// formats
assert.deepEqual(formatOf("plan.PDF"), { kind: "pdf", label: "PDF" });
assert.deepEqual(formatOf("receipt.jpeg"), { kind: "image", label: "JPG" });
assert.deepEqual(formatOf("mep.dwg"), { kind: "other", label: "DWG" });
assert.deepEqual(formatOf("noext"), { kind: "other", label: "FILE" });

console.log("document-rules: ok");
