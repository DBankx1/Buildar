import assert from "node:assert/strict";
import { distance, naira, onSite, progress, when } from "./progress.ts";

const s = (position: number, status: "not_started" | "in_progress" | "submitted" | "approved") => ({ position, status });

const p = progress([s(3, "not_started"), s(1, "approved"), s(2, "submitted")]);
assert.equal(p.current?.position, 2, "first stage not approved is current");
assert.equal(p.approved, 1);
assert.equal(p.percent, 33);
assert.equal(p.next?.position, 3);
assert.equal(progress([s(1, "approved"), s(2, "approved")]).current?.position, 2, "all approved: last stage");
assert.equal(progress([]).current, undefined);

assert.equal(naira(2_140_000_000), "₦21.4m");
assert.equal(naira(4_800_000_000), "₦48m");
assert.equal(naira(85_000_000), "₦850k");
assert.equal(naira(50_000), "₦500");

assert.ok(onSite(40));
assert.ok(!onSite(2300));
assert.ok(!onSite(null), "no distance yet is not on site");
assert.equal(distance(2300), "2.3 km");
assert.equal(distance(450.4), "450 m");

const now = new Date(2026, 11, 16, 12, 0);
assert.equal(when(new Date(2026, 11, 16, 10, 42).toISOString(), now), "Today 10:42");
assert.equal(when(new Date(2026, 11, 14, 16, 5).toISOString(), now), "Mon 16:05");
assert.equal(when(new Date(2026, 10, 2, 9, 0).toISOString(), now), "2 Nov");
console.log("progress ok");
