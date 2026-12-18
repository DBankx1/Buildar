import assert from "node:assert/strict";
import { distance, when } from "./format.ts";

assert.equal(distance(2300), "2.3 km");
assert.equal(distance(450.4), "450 m");

const now = new Date(2026, 11, 16, 12, 0);
assert.equal(when(new Date(2026, 11, 16, 10, 42).toISOString(), now), "Today 10:42");
assert.equal(when(new Date(2026, 11, 14, 16, 5).toISOString(), now), "Mon 16:05");
assert.equal(when(new Date(2026, 10, 2, 9, 0).toISOString(), now), "2 Nov");

console.log("format ok");
