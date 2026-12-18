// The site pin's maths (DESIGN UI23, DATA_MODEL DM43). Pure, so it runs under `node` in tests.
// The functions marked "worklet" also run on the UI thread while the map is dragged.

export const LIMIT_M = 500; // mirrored in migration 17 (pin_site): change both
const EDGE_M = LIMIT_M - 1; // a metre inside, so rounding never lands a pin past the database's check
// The places function's site ground: six 640 px tiles at zoom 17 (building outlines show), 2 across by 3 down,
// drawn at one map pixel per dp so the map is never stretched or blurred. Must match ZOOM, TILE and the grid in
// supabase/functions/places: change both.
export const TILE_DP = 640;
export const COLS = 2;
export const ROWS = 3;
const ZOOM = 17;
const M_PER_DEG = 111320;
const RAD = Math.PI / 180;

export type Point = { lat: number; lng: number };
/** Where a point sits on the map, in dp east (x) and south (y) of the map's centre. */
export type Offset = { x: number; y: number };

/** Metres per dp on the site ground at this latitude (Web Mercator: 156543 m per pixel at zoom 0, halved per zoom level). */
export const metresPerDp = (lat: number) => (156543.03392 * Math.cos(lat * RAD)) / 2 ** ZOOM;

/** The furthest the pin may go from the owner's address, in dp. */
export const limitDp = (mpd: number) => EDGE_M / mpd;

export function toPoint(o: Offset, centre: Point, mpd: number): Point {
  "worklet";
  return {
    lat: centre.lat - (o.y * mpd) / M_PER_DEG,
    lng: centre.lng + (o.x * mpd) / (M_PER_DEG * Math.cos(centre.lat * RAD)),
  };
}

export function toOffset(p: Point, centre: Point, mpd: number): Offset {
  return {
    x: ((p.lng - centre.lng) * M_PER_DEG * Math.cos(centre.lat * RAD)) / mpd,
    y: ((centre.lat - p.lat) * M_PER_DEG) / mpd,
  };
}

/** Great-circle distance in metres, the same sum as the database's distance_m(). */
export function distanceM(a: Point, b: Point) {
  const h = Math.sin(((b.lat - a.lat) * RAD) / 2) ** 2
    + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(((b.lng - a.lng) * RAD) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

/** UI19 rule 4: inside the limit the pin follows the finger; past it, it moves less and less, up to `give` dp further. */
export function stretch(o: Offset, limit: number, give: number): Offset {
  "worklet";
  const d = Math.hypot(o.x, o.y);
  if (d <= limit) return o;
  const over = d - limit;
  const s = limit + (1 - 1 / ((over * 0.55) / give + 1)) * give;
  return { x: (o.x * s) / d, y: (o.y * s) / d };
}

/** The nearest point on or inside the limit. */
export function clampTo(o: Offset, limit: number): Offset {
  "worklet";
  const d = Math.hypot(o.x, o.y);
  return d <= limit ? o : { x: (o.x * limit) / d, y: (o.y * limit) / d };
}

/** "6.44812° N, 3.47286° E": five decimals is about a metre. */
export function formatPoint(p: Point) {
  "worklet";
  return `${Math.abs(p.lat).toFixed(5)}° ${p.lat < 0 ? "S" : "N"}, ${Math.abs(p.lng).toFixed(5)}° ${p.lng < 0 ? "W" : "E"}`;
}

/** Metres rounded to 5, as the sheet shows them. */
export const roundedM = (m: number) => {
  "worklet";
  return Math.round(m / 5) * 5;
};

// A photo within about 100 m of the pinned site counts as on site (DESIGN UI14).
export const ON_SITE_M = 100;
export const onSite = (distanceM: number | null) => distanceM !== null && distanceM <= ON_SITE_M;
