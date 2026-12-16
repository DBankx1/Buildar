import assert from "node:assert/strict";
import { showPhone, toPhone } from "./phone.ts";

assert.equal(toPhone("0701 257 0681"), "2347012570681");
assert.equal(toPhone("+234 701-257-0681"), "2347012570681");
assert.equal(toPhone("2347012570681"), "2347012570681");
assert.equal(toPhone("7012570681"), "2347012570681");
assert.equal(toPhone("0701257068"), null);
assert.equal(toPhone("01234567890"), null);
assert.equal(toPhone(""), null);
assert.equal(showPhone("2347012570681"), "+234\u00A0701\u00A0257\u00A00681");
console.log("phone ok");
