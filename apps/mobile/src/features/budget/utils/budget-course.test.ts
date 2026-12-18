import assert from "node:assert/strict";
import { budgetCourse } from "./budget-course.ts";

const c = budgetCourse([
  { id: "a", budgetKobo: 300, spentKobo: 300 },
  { id: "b", budgetKobo: 600, spentKobo: 150 },
  { id: "c", budgetKobo: 100, spentKobo: 0 },
], "b");
assert.deepEqual(c.blocks.map((b) => b.share), [0.3, 0.6, 0.1], "each stage is as wide as its share of the budget");
assert.deepEqual(c.blocks.map((b) => b.filled), [1, 0.25, 0]);
assert.deepEqual(c.blocks.map((b) => b.current), [false, true, false]);
assert.equal(c.leftKobo, 550);

const over = budgetCourse([{ id: "a", budgetKobo: 100, spentKobo: 250 }, { id: "b", budgetKobo: 0, spentKobo: 5 }], null);
assert.deepEqual(over.blocks.map((b) => [b.filled, b.over]), [[1, true], [1, true]], "spending past a stage's budget fills it and marks it over");
assert.equal(over.leftKobo, -155, "negative: over budget");
assert.deepEqual(budgetCourse([], null).blocks, []);
console.log("budget-course ok");
