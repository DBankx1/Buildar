import assert from "node:assert/strict";
import { arrangePhotos, rowOrder, toRows, whereCounts, withUploads } from "./photo-view.ts";

const now = new Date(2026, 11, 18, 16, 0);
const at = (d: number, h: number) => new Date(2026, 11, d, h).toISOString();
const stage = (position: number) => ({ name: `Stage ${position}`, position });
const photos = [
  { id: "a", takenAt: at(18, 9), distanceM: 20, stage: stage(5) },
  { id: "b", takenAt: at(18, 14), distanceM: 2300, stage: stage(5) },
  { id: "c", takenAt: at(12, 10), distanceM: 40, stage: stage(4) },
  { id: "d", takenAt: at(17, 11), distanceM: 10, stage: stage(4) },
];

// By stage, newest first: later stage first, newest photo first inside it.
const byStage = arrangePhotos(photos, { by: "stage", order: "new", where: "all" }, now);
assert.deepEqual(byStage.map((g) => g.title), ["Stage 5", "Stage 4"]);
assert.deepEqual(byStage.map((g) => g.photos.map((p) => p.id)), [["b", "a"], ["d", "c"]]);

// Oldest first turns both round.
const old = arrangePhotos(photos, { by: "stage", order: "old", where: "all" }, now);
assert.deepEqual(old.map((g) => g.photos.map((p) => p.id)), [["c", "d"], ["a", "b"]]);

// By date: one group a day, named as people say it.
const byDate = arrangePhotos(photos, { by: "date", order: "new", where: "all" }, now);
assert.deepEqual(byDate.map((g) => g.title), ["Today", "Yesterday", "Sat 12 Dec"]);

// Where: within 100 m is on site.
assert.deepEqual(arrangePhotos(photos, { by: "date", order: "new", where: "off" }, now).flatMap((g) => g.photos.map((p) => p.id)), ["b"]);
assert.deepEqual(whereCounts(photos), { all: 4, on: 3, off: 1 });

// Photos for no stage form the last group, whichever way round.
const general = { id: "g", takenAt: at(18, 15), distanceM: 5, stage: null };
for (const order of ["new", "old"] as const) {
  const groups = arrangePhotos([...photos, general], { by: "stage", order, where: "all" }, now);
  assert.equal(groups.at(-1)?.title, null);
  assert.deepEqual(groups.at(-1)?.photos.map((p) => p.id), ["g"]);
}

// The Overview row: the stage being built, then earlier stages latest first, then no stage; newest first in each.
const earlier = { id: "e", takenAt: at(18, 16), distanceM: 5, stage: stage(2) };
assert.deepEqual(rowOrder([general, earlier, ...photos], 5).map((p) => p.id), ["b", "a", "d", "c", "e", "g"]);

// Uploads: a posting one stands in the row; once the server has it, the phone's copy stays its picture.
const shots = [{ ...photos[0], url: "https://a" }, { id: "u1", takenAt: at(18, 15), distanceM: 5, stage: stage(5), url: "https://u1" }];
const merged = withUploads(shots, [
  { id: "u1", uri: "file://u1", at: "t", stage: stage(5), state: "posted" },
  { id: "u2", uri: "file://u2", at: "t", stage: null, state: "posting" },
]);
assert.deepEqual(merged.map((p) => [p.id, p.url]), [["u2", "file://u2"], [photos[0].id, "https://a"], ["u1", "file://u1"]]);

// The grid list: a heading per group, then rows of three.
const rows = toRows([{ key: "s5", title: "Lintel", position: 5, photos: [1, 2, 3, 4] }, { key: "s4", title: "DPC", position: 4, photos: [5] }], 3);
assert.deepEqual(rows.map((r) => (r.kind === "head" ? r.key : r.photos)), ["s5", [1, 2, 3], [4], "s4", [5]]);

console.log("photo-view ok");
