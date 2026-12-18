// Google address search for the site step (DM35). The Google key stays here, never in the app.
// Signed-in callers only (verify_jwt stays on). Secret: GOOGLE_MAPS_API_KEY, with the
// Places API (New) and Maps Static API enabled on it.
// POST { action: "suggest", input, session }  -> { suggestions: [{ id, main, secondary }] }
// POST { action: "place", id, session }        -> { address, lat, lng }
// POST { action: "map", lat, lng }             -> { image: "data:image/png;base64,..." }
// POST { action: "map", lat, lng, wide: true } -> { images: [6] }: the site pin's ground, 2 across by 3 down, row by row, JPEG

const KEY = Deno.env.get("GOOGLE_MAPS_API_KEY");
const ZOOM = 17; // close enough to see each building's outline; mirrored in apps/mobile/src/features/site/utils/site-geo.ts
const TILE = 640; // px per side at scale 1, the most the Static API gives

// The latitude `dy` map pixels south of `lat` at ZOOM (Web Mercator), so tiles meet without a seam.
function shiftLat(lat: number, dy: number) {
  const world = 256 * 2 ** ZOOM;
  const s = Math.sin((lat * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * world + dy;
  return (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / world))) * 180) / Math.PI;
}

/** A Google static map as a data URI, or null when Google refuses. */
async function staticMap(query: string, mime: "png" | "jpeg") {
  const res = await fetch(`https://maps.googleapis.com/maps/api/staticmap?${query}&key=${KEY}`);
  if (!res.ok) return null;
  const bytes = new Uint8Array(await res.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:image/${mime};base64,${btoa(bin)}`;
}

const fail = (status: number, message: string) => Response.json({ error: message }, { status });
const isCoord = (n: unknown, max: number): n is number => typeof n === "number" && Math.abs(n) <= max;
const isToken = (s: unknown) => typeof s === "string" && /^[\w-]{8,64}$/.test(s);

// The gateway checks the token's signature, but the app's public key passes it too (as the anon role).
// Only signed-in people may spend Google quota.
function signedIn(req: Request) {
  try {
    const part = (req.headers.get("Authorization") ?? "").replace(/^Bearer /, "").split(".")[1];
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "="));
    return JSON.parse(json).role === "authenticated";
  } catch {
    return false;
  }
}

Deno.serve(async (req) => {
  if (!signedIn(req)) return fail(401, "sign in first");
  if (!KEY) return fail(500, "missing secret GOOGLE_MAPS_API_KEY");
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail(400, "expected JSON");
  }
  const headers = { "X-Goog-Api-Key": KEY, "Content-Type": "application/json" };

  if (body.action === "suggest") {
    const input = typeof body.input === "string" ? body.input.trim() : "";
    if (input.length < 2 || input.length > 200 || !isToken(body.session)) return fail(400, "bad input");
    const res = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
      method: "POST",
      headers,
      // Sites are in Nigeria (PRODUCT D1), wherever the owner lives.
      body: JSON.stringify({ input, sessionToken: body.session, includedRegionCodes: ["ng"] }),
    });
    if (!res.ok) return fail(502, `google ${res.status}`);
    const data = await res.json();
    const suggestions = (data.suggestions ?? [])
      .map((s: { placePrediction?: Record<string, any> }) => s.placePrediction)
      .filter(Boolean)
      .map((p: Record<string, any>) => ({
        id: p.placeId,
        main: p.structuredFormat?.mainText?.text ?? p.text?.text,
        secondary: p.structuredFormat?.secondaryText?.text ?? "",
      }));
    return Response.json({ suggestions });
  }

  if (body.action === "place") {
    if (typeof body.id !== "string" || !/^[\w-]{10,300}$/.test(body.id) || !isToken(body.session)) {
      return fail(400, "bad input");
    }
    // The session token closes the search session, so Google bills the searches and this lookup as one.
    const res = await fetch(`https://places.googleapis.com/v1/places/${body.id}?sessionToken=${body.session}`, {
      headers: { ...headers, "X-Goog-FieldMask": "formattedAddress,location" },
    });
    if (!res.ok) return fail(502, `google ${res.status}`);
    const p = await res.json();
    return Response.json({ address: p.formattedAddress, lat: p.location?.latitude, lng: p.location?.longitude });
  }

  if (body.action === "map") {
    const lat = body.lat, lng = body.lng;
    if (!isCoord(lat, 90) || !isCoord(lng, 180)) return fail(400, "bad input");
    if (body.wide !== true) {
      const at = `${lat},${lng}`;
      const image = await staticMap(`center=${at}&zoom=16&size=640x320&scale=2&markers=color:0x330072%7C${at}`, "png");
      return image ? Response.json({ image }) : fail(502, "google map failed");
    }
    // The site pin's ground: six 640 px squares at ZOOM around the address, which the app
    // lays out at one map pixel per dp (features/site/utils/site-geo.ts reads its scale from these numbers). No icons, softer colour.
    const style = "&style=feature:poi%7Cvisibility:off&style=feature:transit%7Cvisibility:off&style=saturation:-40&format=jpg";
    // Columns either side of the point, rows above, on and below it: enough for a pin 500 m out in any direction.
    const world = 256 * 2 ** ZOOM;
    const centres = [-TILE, 0, TILE].flatMap((dy) => [-TILE / 2, TILE / 2].map((dx) => [shiftLat(lat, dy), lng + (dx * 360) / world]));
    const tiles = await Promise.all(centres.map(([la, ln]) =>
      staticMap(`center=${la},${ln}&zoom=${ZOOM}&size=${TILE}x${TILE}&scale=2${style}`, "jpeg")));
    return tiles.every(Boolean) ? Response.json({ images: tiles }) : fail(502, "google map failed");
  }

  return fail(400, "unknown action");
});
