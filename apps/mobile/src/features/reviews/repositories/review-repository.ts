import { EVIDENCE, signedPhotos } from "@/features/photos/repositories/photo-repository";
import type { Photo } from "@/features/photos/types/photo.types";
import { supabase } from "@/infrastructure/supabase";

// The stage review: what the contractor sent, and the owner's decision. Each function throws the Supabase error.

export type Review = {
  submissionId: string;
  projectId: string;
  stageName: string;
  by: string;
  byColour: string | null; // their saved avatar colour
  sentAt: string;
  note: string | null;
  photos: Photo[];
  checks: { label: string; result: "pass" | "fail" | "na" | null }[];
};

/** The submission waiting on the owner in this project, if any (one stage at a time, DM2). */
export async function loadReview(projectId: string): Promise<Review | null> {
  const stage = await supabase.from("stage").select("id, name").eq("project_id", projectId).eq("status", "submitted")
    .order("position").limit(1).maybeSingle();
  if (stage.error) throw stage.error;
  if (!stage.data) return null;

  const [sub, items] = await Promise.all([
    supabase.from("submission").select("id, created_at, evidence_ids, note, by:profile(name, avatar_colour)")
      .eq("stage_id", stage.data.id).order("created_at", { ascending: false }).limit(1).single(),
    supabase.from("checklist_item").select("label, position, checklist_result(result, created_at)")
      .eq("stage_id", stage.data.id).order("position"),
  ]);
  if (sub.error) throw sub.error;
  if (items.error) throw items.error;

  const ev = await supabase.from("evidence").select(EVIDENCE).in("id", sub.data.evidence_ids).eq("kind", "photo")
    .order("created_at", { ascending: false });
  if (ev.error) throw ev.error;

  return {
    submissionId: sub.data.id,
    projectId,
    stageName: stage.data.name,
    by: sub.data.by?.name ?? "",
    byColour: sub.data.by?.avatar_colour ?? null,
    sentAt: sub.data.created_at,
    note: sub.data.note,
    photos: await signedPhotos(ev.data),
    checks: items.data.map((i) => ({
      label: i.label,
      // Results are append-only (DM5); the newest one counts.
      result: ([...i.checklist_result].sort((a, b) => b.created_at.localeCompare(a.created_at))[0]?.result ?? null) as Review["checks"][number]["result"],
    })),
  };
}

/** Approve, or ask for changes with a reason (required by the database, D9). */
export async function decide(review: Pick<Review, "submissionId" | "projectId">, outcome: "approved" | "rejected", reason?: string) {
  const { error } = await supabase.from("decision").insert({
    project_id: review.projectId, submission_id: review.submissionId, outcome, reason: reason?.trim() || null,
  });
  if (error) throw error;
}

/** Stages waiting for this owner's decision: how many, and the project of the first, for the Review button. */
export async function loadReviewQueue(me: string) {
  // The owner is a person's active owner membership; a company owns the project (DM41).
  const { data, error } = await supabase.from("stage").select("project_id, project!inner(membership!inner(user_id))")
    .eq("status", "submitted").eq("project.membership.user_id", me).eq("project.membership.role", "owner")
    .is("project.membership.ended_at", null).order("position");
  if (error) throw error;
  return { count: data.length, projectId: data[0]?.project_id ?? null };
}
