// Google address search for the site step (DM35). The Google key stays here, never in the app.
// Signed-in callers only (verify_jwt stays on). Secret: GOOGLE_MAPS_API_KEY, with the
// Places API (New) and Maps Static API enabled on it.
// POST { action: "suggest", input, session }  -> { suggestions: [{ id, main, secondary }] }
// POST { action: "place", id, session }        -> { address, lat, lng }
// POST { action: "map", lat, lng }             -> { image: "data:image/png;base64,..." }

const KEY = Deno.env.get("GOOGLE_MAPS_API_KEY");
const fail = (status: number, message: string) => Response.json({ error: message }, { status });
const isCoord = (n: unknown, max: number) => typeof n === "number" && Math.abs(n) <= max;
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
    if (!isCoord(body.lat, 90) || !isCoord(body.lng, 180)) return fail(400, "bad input");
    const at = `${body.lat},${body.lng}`;
    const url = `https://maps.googleapis.com/maps/api/staticmap?center=${at}&zoom=16&size=640x320&scale=2` +
      `&markers=color:0x330072%7C${at}&key=${KEY}`;
    const res = await fetch(url);
    if (!res.ok) return fail(502, `google ${res.status}`);
    const bytes = new Uint8Array(await res.arrayBuffer());
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return Response.json({ image: `data:image/png;base64,${btoa(bin)}` });
  }

  return fail(400, "unknown action");
});
