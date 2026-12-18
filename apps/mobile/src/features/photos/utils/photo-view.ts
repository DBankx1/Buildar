import { day } from "../../../shared/utils/format.ts";
import { onSite } from "../../site/utils/site-geo.ts";

// How Site photos are arranged: grouped by stage or by day, newest or oldest first, and where they were taken.
export type PhotoView = { by: "stage" | "date"; order: "new" | "old"; where: "all" | "on" | "off" };
export type ArrangedPhoto = { id: string; takenAt: string; distanceM: number | null; stage: { name: string; position: number } | null };
export type Upload = { id: string; uri: string; at: string; stage: ArrangedPhoto["stage"]; state: "posting" | "failed" | "posted" };
type Shot = ArrangedPhoto & { url: string };

export const OVERVIEW_PHOTOS = 10; // the Overview row shows at most this many; See all opens the rest

/** Photos with this session's uploads: one still posting (or failed) stands where it will land; one already posted
 * shows from the phone's own copy, so it never goes blank while the server's copy loads. */
export function withUploads(photos: Shot[], uploads: Upload[]): Shot[] {
  const mine = new Map(uploads.map((u) => [u.id, u]));
  const loaded = photos.map((p) => (mine.has(p.id) ? { ...p, url: mine.get(p.id)!.uri } : p));
  const have = new Set(photos.map((p) => p.id));
  const waiting = uploads.filter((u) => !have.has(u.id)).map((u) => ({ id: u.id, url: u.uri, takenAt: u.at, distanceM: null, stage: u.stage }));
  return [...waiting, ...loaded];
}

export type PhotoGroup<P> = { key: string; title: string | null; position: number | null; photos: P[] }; // title null: no stage

const matches = (p: ArrangedPhoto, where: PhotoView["where"]) => where === "all" || (where === "on") === onSite(p.distanceM);

/** Photos in groups, each group and the photos in it in the chosen order. */
export function arrangePhotos<P extends ArrangedPhoto>(photos: P[], view: PhotoView, now = new Date()): PhotoGroup<P>[] {
  const sign = view.order === "new" ? -1 : 1;
  const sorted = photos.filter((p) => matches(p, view.where))
    .sort((a, b) => sign * (Date.parse(a.takenAt) - Date.parse(b.takenAt)));
  const groups = new Map<string, PhotoGroup<P>>();
  for (const p of sorted) {
    const key = view.by === "stage" ? `s${p.stage?.position ?? "-"}` : day(p.takenAt, now);
    const group = groups.get(key) ?? { key, title: view.by === "stage" ? p.stage?.name ?? null : key, position: p.stage?.position ?? null, photos: [] };
    group.photos.push(p);
    groups.set(key, group);
  }
  const list = [...groups.values()];
  // By date the groups already follow the photos; by stage they follow the build, later stages first when newest first,
  // and photos for no stage come last either way.
  return view.by === "stage" ? list.sort((a, b) => (a.position === null ? 1 : 0) - (b.position === null ? 1 : 0)
    || sign * ((a.position ?? 0) - (b.position ?? 0))) : list;
}

export type GridItem<P> = { key: string; kind: "head"; group: PhotoGroup<P> } | { key: string; kind: "row"; photos: P[] };

/** Groups laid out for a list that draws only what's on screen: each group's heading, then its photos in rows. */
export function toRows<P>(groups: PhotoGroup<P>[], perRow: number): GridItem<P>[] {
  return groups.flatMap((group) => [
    { key: group.key, kind: "head" as const, group },
    ...Array.from({ length: Math.ceil(group.photos.length / perRow) }, (_, r) => ({
      key: `${group.key}:${r}`, kind: "row" as const, photos: group.photos.slice(r * perRow, (r + 1) * perRow),
    })),
  ]);
}

/** The Overview row: the stage being built first, then earlier stages, latest first, then photos for no stage; newest first in each. */
export function rowOrder<P extends ArrangedPhoto>(photos: P[], current: number | null): P[] {
  const rank = (p: P) => p.stage === null ? Infinity : p.stage.position === current ? -Infinity : (current ?? 0) - p.stage.position;
  return [...photos].sort((a, b) => (rank(a) === rank(b) ? 0 : rank(a) < rank(b) ? -1 : 1) || Date.parse(b.takenAt) - Date.parse(a.takenAt));
}

/** How many photos each "where" choice would show. */
export function whereCounts(photos: ArrangedPhoto[]) {
  const on = photos.filter((p) => onSite(p.distanceM)).length;
  return { all: photos.length, on, off: photos.length - on };
}
