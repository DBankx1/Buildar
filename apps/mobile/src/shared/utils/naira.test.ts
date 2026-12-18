import assert from "node:assert/strict";
import { koboFrom, naira, nairaDigits } from "./naira.ts";

assert.equal(naira(2_140_000_000), "₦21.4m");
assert.equal(naira(4_800_000_000), "₦48m");
assert.equal(naira(85_000_000), "₦850k");
assert.equal(naira(50_000), "₦500");

// money typed into fields
assert.equal(koboFrom("₦48,000,000"), 4_800_000_000);
assert.equal(koboFrom(""), 0);
assert.equal(nairaDigits(4_800_000_000), "48,000,000");

console.log("naira ok");
