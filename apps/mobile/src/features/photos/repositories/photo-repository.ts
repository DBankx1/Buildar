import type { Photo } from "@/features/photos/types/photo.types";
import type { Fix } from "@/infrastructure/location";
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

/** Uploads the photo, then records it. The server sets the time and how far from the site it was taken (D26, D33). */
export async function postSitePhoto(projectId: string, stageId: string | null, uri: string, fix: Fix, id = newId()) {
  const path = `${projectId}/${id}/photo.jpg`;
  const body = await (await fetch(uri)).arrayBuffer();
  const upload = await supabase.storage.from("evidence").upload(path, body, { contentType: "image/jpeg", upsert: false });
  if (upload.error) throw upload.error;
  // shortcut: if this insert fails the file stays in storage with no row, so nobody sees it; sweep orphans if storage costs matter.
  const { error } = await supabase.from("evidence").insert({
    id, project_id: projectId, stage_id: stageId, kind: "photo", media_path: path,
    lat: fix.lat, lng: fix.lng, accuracy_m: fix.accuracyM, captured_at: new Date().toISOString(),
  });
  if (error) throw error;
  return id;
}
