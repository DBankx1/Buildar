import assert from "node:assert/strict";
import { toPhone } from "./phone.ts";

assert.equal(toPhone("0701 257 0681"), "2347012570681");
assert.equal(toPhone("+234 701-257-0681"), "2347012570681");
assert.equal(toPhone("2347012570681"), "2347012570681");
assert.equal(toPhone("7012570681"), "2347012570681");
assert.equal(toPhone("0701257068"), null);
assert.equal(toPhone("01234567890"), null);
assert.equal(toPhone(""), null);
console.log("phone ok");
