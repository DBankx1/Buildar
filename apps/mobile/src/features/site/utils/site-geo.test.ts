import assert from "node:assert/strict";
import { clampTo, distanceM, formatPoint, limitDp, LIMIT_M, metresPerDp, onSite, stretch, toOffset, toPoint } from "./site-geo.ts";

const lekki = { lat: 6.4474, lng: 3.472 };
const mpd = metresPerDp(lekki.lat);
assert.ok(mpd > 1.18 && mpd < 1.2, "about 1.19 m per dp in Lagos: zoom 17 at true size");

// dp on the map and points agree both ways, and with the database's distance
const p = toPoint({ x: 30, y: -40 }, lekki, mpd);
const back = toOffset(p, lekki, mpd);
assert.ok(Math.abs(back.x - 30) < 1e-6 && Math.abs(back.y + 40) < 1e-6, "round trip");
assert.ok(Math.abs(distanceM(lekki, p) - 50 * mpd) < 0.5, "50 dp is 50 dp of metres");

// a pin held at the edge is inside the database's 500 m
const edge = toPoint(clampTo({ x: 900, y: -400 }, limitDp(mpd)), lekki, mpd);
assert.ok(distanceM(lekki, edge) <= LIMIT_M, "the edge passes pin_site");
assert.ok(distanceM(lekki, edge) > LIMIT_M - 2, "and is the edge");

// rubber band: free inside, resisting past the limit, never past limit + give
assert.deepEqual(stretch({ x: 10, y: 0 }, 100, 90), { x: 10, y: 0 });
const pulled = stretch({ x: 200, y: 0 }, 100, 90);
assert.ok(pulled.x > 100 && pulled.x < 200, "resists past the limit");
assert.ok(stretch({ x: 100000, y: 0 }, 100, 90).x < 190, "never past the give");

assert.equal(formatPoint({ lat: 6.448123, lng: 3.472864 }), "6.44812° N, 3.47286° E");
assert.equal(formatPoint({ lat: -1.5, lng: -0.25 }), "1.50000° S, 0.25000° W");
assert.ok(onSite(40));
assert.ok(!onSite(2300));
assert.ok(!onSite(null), "no distance yet is not on site");

console.log("site-geo ok");
