import { router } from "expo-router";
import { useMemo, useSyncExternalStore } from "react";
import { EVIDENCE, photos, type Photo } from "@/lib/dashboard";
import { pickFile } from "@/lib/documents";
import { newId } from "@/lib/id";
import type { Upload } from "@/lib/photo-view";
import type { Fix } from "@/lib/location";
import { supabase } from "@/lib/supabase";

// Site photos: every photo of a project for the Site photos page, and posting a new one from the camera.

/** Every site photo on the project, newest first. */
export async function listSitePhotos(projectId: string): Promise<Photo[]> {
  // shortcut: the newest 300; page with a cursor if sites ever post more than that.
  const { data, error } = await supabase.from("evidence").select(EVIDENCE).eq("kind", "photo").eq("project_id", projectId)
    .order("created_at", { ascending: false }).limit(300);
  if (error) throw error;
  return photos(data);
}

export type StageChoice = { id: string; name: string; position: number };

/** The stages a photo can be for: the one being built, then the ones before it, latest first. A photo may also be for no stage. */
export async function stageChoices(projectId: string): Promise<StageChoice[]> {
  const { data, error } = await supabase.from("stage").select("id, name, position, status").eq("project_id", projectId).order("position");
  if (error) throw error;
  const building = data.findIndex((s) => s.status !== "approved");
  return data.slice(0, building === -1 ? data.length : building + 1).reverse().map(({ id, name, position }) => ({ id, name, position }));
}

/** Opens the camera, then the photo check screen. Resolves false when the camera isn't allowed. */
export async function takeSitePhoto(projectId: string) {
  const shot = await pickFile("camera", "site-photo");
  if (shot === "denied") return false;
  if (shot) router.push({ pathname: "/project/[id]/photo", params: { id: projectId, uri: shot.file.uri } });
  return true;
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

// Uploads run here, not on the photo screen, so the person is back on the photos at once and sees the new one
// waiting where it will land (DESIGN UI25). One that fails stays, so it can be tried again and nothing is lost.
// shortcut: uploads live for the session; one still running when the app is closed is lost. Queue to disk if that bites.
type Running = Upload & { projectId: string; stageId: string | null; fix: Fix };
let uploads: Running[] = [];
let posted: string | null = null; // the last one up, for Overview's landing pulse (UI19 rule 1)
const listeners = new Set<() => void>();
const publish = (next: Running[]) => { uploads = next; listeners.forEach((l) => l()); };
const mark = (id: string, state: Upload["state"]) => publish(uploads.map((u) => (u.id === id ? { ...u, state } : u)));

function run(u: Running) {
  mark(u.id, "posting");
  postSitePhoto(u.projectId, u.stageId, u.uri, u.fix, u.id).then(() => { posted = u.id; mark(u.id, "posted"); }, () => mark(u.id, "failed"));
}

export function startUpload(projectId: string, stage: { id: string | null; name: string; position: number } | null, uri: string, fix: Fix) {
  const u: Running = { id: newId(), projectId, stageId: stage?.id ?? null, uri, fix, at: new Date().toISOString(),
    stage: stage?.id ? { name: stage.name, position: stage.position } : null, state: "posting" };
  publish([...uploads, u]);
  run(u);
}

export function retryUpload(id: string) {
  const u = uploads.find((x) => x.id === id && x.state === "failed");
  if (u) run(u);
}

export function takePosted() { const id = posted; posted = null; return id; }

/** This project's uploads this session, and how many are up, so a screen can reload when one lands. */
export function useUploads(projectId: string) {
  const all = useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => uploads);
  return useMemo(() => {
    const mine = all.filter((u) => u.projectId === projectId);
    return { uploads: mine, posted: mine.filter((u) => u.state === "posted").length };
  }, [all, projectId]);
}
