import assert from "node:assert/strict";
import { progress } from "./progress.ts";

const s = (position: number, status: "not_started" | "in_progress" | "submitted" | "approved") => ({ position, status });

const p = progress([s(3, "not_started"), s(1, "approved"), s(2, "submitted")]);
assert.equal(p.current?.position, 2, "first stage not approved is current");
assert.equal(p.approved, 1);
assert.equal(p.percent, 33);
assert.equal(p.next?.position, 3);
assert.equal(progress([s(1, "approved"), s(2, "approved")]).current?.position, 2, "all approved: last stage");
assert.equal(progress([]).current, undefined);

console.log("progress ok");
