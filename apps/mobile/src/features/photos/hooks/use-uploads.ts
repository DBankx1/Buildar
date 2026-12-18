import { useMemo, useSyncExternalStore } from "react";
import { postSitePhoto } from "@/features/photos/repositories/photo-repository";
import type { Upload } from "@/features/photos/utils/photo-view";
import type { Fix } from "@/infrastructure/location";
import { newId } from "@/shared/utils/id";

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
