import assert from "node:assert/strict";
import { fromIsoDate, isEmail, toDob } from "./dob.ts";

assert.equal(toDob("02/04/1985"), "1985-04-02");
assert.equal(toDob(" 2-4-1985 "), "1985-04-02");
assert.equal(toDob(""), null);
assert.equal(toDob("31/02/1990"), undefined, "no 31 February");
assert.equal(toDob("1985-04-02"), undefined, "day first only");
assert.equal(toDob("01/01/2999"), undefined, "not in the future");
assert.ok(isEmail("ada@example.com"));
assert.ok(!isEmail("ada@example"));
assert.equal(fromIsoDate("1985-04-02"), "02/04/1985");
assert.equal(fromIsoDate(null), "");
assert.equal(toDob(fromIsoDate("1985-04-02")), "1985-04-02", "round trip");
console.log("dob ok");
