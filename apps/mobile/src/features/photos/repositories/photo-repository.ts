import type { Photo } from "@/features/photos/types/photo.types";
import type { Fix } from "@/infrastructure/location";
import { displayCopy } from "@/infrastructure/photo-resize";
import { supabase } from "@/infrastructure/supabase";
import { newId } from "@/shared/utils/id";

// Site photos: signed links to the private evidence photos, every photo of a project, and posting a new one.

type EvidenceRow = { id: string; project_id: string; media_path: string; created_at: string; distance_m: number | null;
  stage: { name: string; position: number } | null };

/** Signed links for private evidence photos, in the order given. */
export async function signedPhotos(rows: EvidenceRow[]): Promise<Photo[]> {
  if (!rows.length) return [];
  const { data, error } = await supabase.storage.from("evidence").createSignedUrls(rows.map((r) => r.media_path), 60 * 60);
  if (error) throw error;
  return rows.flatMap((r, i) => data[i]?.signedUrl
    ? [{ id: r.id, url: data[i].signedUrl, takenAt: r.created_at, distanceM: r.distance_m, stage: r.stage }] : []);
}

export const EVIDENCE = "id, project_id, media_path, created_at, distance_m, stage(name, position)";

/** Every site photo on the project, newest first. */
export async function listSitePhotos(projectId: string): Promise<Photo[]> {
  // shortcut: the newest 300; page with a cursor if sites ever post more than that.
  const { data, error } = await supabase.from("evidence").select(EVIDENCE).eq("kind", "photo").eq("project_id", projectId)
    .order("created_at", { ascending: false }).limit(300);
  if (error) throw error;
  return signedPhotos(data);
}

export type StageChoice = { id: string; name: string; position: number };

/** The stages a photo can be for: the one being built, then the ones before it, latest first. A photo may also be for no stage. */
export async function stageChoices(projectId: string): Promise<StageChoice[]> {
  const { data, error } = await supabase.from("stage").select("id, name, position, status").eq("project_id", projectId).order("position");
  if (error) throw error;
  const building = data.findIndex((s) => s.status !== "approved");
  return data.slice(0, building === -1 ? data.length : building + 1).reverse().map(({ id, name, position }) => ({ id, name, position }));
}

/** Uploads the photo and a small WebP copy for lists, then records it. The original is kept untouched as evidence (DM13).
 * The server sets the time and how far from the site it was taken (D26, D33). */
export async function postSitePhoto(projectId: string, stageId: string | null, uri: string, fix: Fix, id = newId()) {
  const originalPath = `${projectId}/${id}/photo.jpg`;
  await uploadOnce(originalPath, uri, "image/jpeg");
  const displayPath = await uploadDisplayCopy(`${projectId}/${id}/photo.webp`, uri);
  // shortcut: if this insert fails the files stay in storage with no row, so nobody sees them; sweep orphans if storage costs matter.
  const { error } = await supabase.from("evidence").insert({
    id, project_id: projectId, stage_id: stageId, kind: "photo",
    media_path: displayPath ?? originalPath, original_path: displayPath ? originalPath : null,
    lat: fix.lat, lng: fix.lng, accuracy_m: fix.accuracyM, captured_at: new Date().toISOString(),
  });
  if (error) throw error;
  return id;
}

// A photo is never lost because its copy couldn't be made: lists then show the original, as for older photos.
async function uploadDisplayCopy(path: string, uri: string): Promise<string | null> {
  try {
    await uploadOnce(path, await displayCopy(uri), "image/webp");
    return path;
  } catch {
    return null;
  }
}

// A retry after a half-finished post finds its file already there: that file is the same photo, so carry on.
async function uploadOnce(path: string, uri: string, contentType: string) {
  const body = await (await fetch(uri)).arrayBuffer();
  const { error } = await supabase.storage.from("evidence").upload(path, body, { contentType, upsert: false });
  if (error && (error as { code?: string }).code !== "ResourceAlreadyExists") throw error;
}

export type PhotoDetail = Photo & { originalUrl: string; by: string; authorId: string; canRemove: boolean };

/** One site photo for the viewer: its small copy (already cached from the list), the original, and who took it. */
export async function loadSitePhoto(id: string): Promise<PhotoDetail> {
  const [row, removable] = await Promise.all([
    supabase.from("evidence").select(`${EVIDENCE}, original_path, author_id, author:profile(name)`).eq("id", id).single(),
    supabase.rpc("can_remove_evidence", { p_evidence: id }),
  ]);
  if (row.error) throw row.error;
  if (removable.error) throw removable.error;
  const original = row.data.original_path ?? row.data.media_path;
  const [photo] = await signedPhotos([row.data]);
  const { data, error } = await supabase.storage.from("evidence").createSignedUrl(original, 60 * 60);
  if (error) throw error;
  if (!photo) throw new Error("photo link missing");
  return { ...photo, originalUrl: data.signedUrl, by: row.data.author?.name ?? "", authorId: row.data.author_id, canRemove: removable.data };
}

/** Hides the photo from everyone; the database allows it only for the person who took it, and not once it is proof (DM47). */
export async function removeSitePhoto(id: string) {
  const { error } = await supabase.rpc("remove_evidence", { p_evidence: id });
  if (error) throw error;
}
