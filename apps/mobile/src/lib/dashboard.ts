import { supabase } from "@/lib/supabase";
import type { StageStatus } from "@/lib/progress";

// Data for the home list, the project overview and the review sheet. Each function throws the
// Supabase error; show it with authMessage. Money arrays come back empty for anyone without money
// access (RLS, DM10), so a budget of 0 means "don't show money".

export type Stage = { id: string; name: string; position: number; status: StageStatus; budgetKobo: number; spentKobo: number };
export type Photo = { id: string; url: string; takenAt: string; distanceM: number | null };
export type Person = { id: string; name: string; role: string };
export type Issue = { id: string; title: string; raisedBy: string; raisedAt: string };

export type ProjectSummary = {
  id: string;
  name: string;
  address: string | null;
  role: string;
  stages: Stage[];
  photo: Photo | null;
  reviews: number; // stages waiting for the owner's decision
  alerts: number; // budget alerts on stages still being built
  disputes: number; // payments the contractor disputed
  openIssues: Issue[];
  pendingPaymentKobo: number;
  team: Person[];
};

const PROJECT = `id, name, address,
  stage(id, name, position, status, stage_budget(amount_kobo), expense(amount_kobo),
    issue(id, title, status, created_at, raiser:profile(name))),
  budget_alert(stage_id), payment(amount_kobo, contractor_status),
  membership(role, ended_at, profile(id, name))`;

type Row = {
  id: string; name: string; address: string | null;
  stage: { id: string; name: string; position: number; status: string;
    stage_budget: { amount_kobo: number }[]; expense: { amount_kobo: number }[];
    issue: { id: string; title: string; status: string; created_at: string; raiser: { name: string | null } | null }[] }[];
  budget_alert: { stage_id: string | null }[];
  payment: { amount_kobo: number; contractor_status: string }[];
  membership: { role: string; ended_at: string | null; profile: { id: string; name: string | null } | null }[];
};

const sum = (rows: { amount_kobo: number }[]) => rows.reduce((t, r) => t + r.amount_kobo, 0);

function summarise(row: Row, me: string, photo: Photo | null): ProjectSummary {
  const stages = row.stage.map((s) => ({
    id: s.id, name: s.name, position: s.position, status: s.status as StageStatus,
    budgetKobo: sum(s.stage_budget), spentKobo: sum(s.expense),
  }));
  const building = new Set(stages.filter((s) => s.status !== "approved").map((s) => s.id));
  const team = row.membership.filter((m) => !m.ended_at && m.profile)
    .map((m) => ({ id: m.profile!.id, name: m.profile!.name ?? "", role: m.role }));
  return {
    id: row.id, name: row.name, address: row.address,
    role: team.find((p) => p.id === me)?.role ?? "viewer",
    stages, photo,
    reviews: stages.filter((s) => s.status === "submitted").length,
    alerts: row.budget_alert.filter((a) => a.stage_id && building.has(a.stage_id)).length,
    disputes: row.payment.filter((p) => p.contractor_status === "disputed").length,
    openIssues: row.stage.flatMap((s) => s.issue).filter((i) => i.status === "open")
      .map((i) => ({ id: i.id, title: i.title, raisedBy: i.raiser?.name ?? "", raisedAt: i.created_at }))
      .sort((a, b) => b.raisedAt.localeCompare(a.raisedAt)),
    pendingPaymentKobo: sum(row.payment.filter((p) => p.contractor_status === "pending")),
    team,
  };
}

/** What needs the owner now: reviews, budget alerts and disputed payments. Others act elsewhere. */
export const needsYou = (p: ProjectSummary) => (p.role === "owner" ? p.reviews + p.alerts + p.disputes : 0);

type EvidenceRow = { id: string; project_id: string; media_path: string; created_at: string; distance_m: number | null };

/** Signed links for private evidence photos, in the order given. */
async function photos(rows: EvidenceRow[]): Promise<Photo[]> {
  if (!rows.length) return [];
  const { data, error } = await supabase.storage.from("evidence").createSignedUrls(rows.map((r) => r.media_path), 60 * 60);
  if (error) throw error;
  return rows.flatMap((r, i) => data[i]?.signedUrl
    ? [{ id: r.id, url: data[i].signedUrl, takenAt: r.created_at, distanceM: r.distance_m }] : []);
}

const EVIDENCE = "id, project_id, media_path, created_at, distance_m";

/** Every project this person is on, those needing them first. */
export async function listProjects(me: string): Promise<ProjectSummary[]> {
  const { data, error } = await supabase.from("project").select(PROJECT).order("created_at");
  if (error) throw error;
  const rows = data as unknown as Row[];
  if (!rows.length) return [];

  // shortcut: newest 100 photos across all projects, enough for one cover each; move to a view if owners run many busy sites.
  const ev = await supabase.from("evidence").select(EVIDENCE).eq("kind", "photo")
    .in("project_id", rows.map((r) => r.id)).order("created_at", { ascending: false }).limit(100);
  if (ev.error) throw ev.error;
  const latest = rows.flatMap((r) => ev.data.find((e) => e.project_id === r.id) ?? []);
  const covers = await photos(latest);

  const coverOf = (projectId: string) => covers.find((c) => c.id === latest.find((l) => l.project_id === projectId)?.id) ?? null;
  return rows
    .map((r) => summarise(r, me, coverOf(r.id)))
    .sort((a, b) => needsYou(b) - needsYou(a));
}

/** One project with its newest site photos, newest first. */
export async function loadProject(id: string, me: string) {
  const [project, ev] = await Promise.all([
    supabase.from("project").select(PROJECT).eq("id", id).single(),
    supabase.from("evidence").select(EVIDENCE).eq("kind", "photo").eq("project_id", id)
      .order("created_at", { ascending: false }).limit(8),
  ]);
  if (project.error) throw project.error;
  if (ev.error) throw ev.error;
  const recent = await photos(ev.data);
  return { project: summarise(project.data as unknown as Row, me, recent[0] ?? null), recent };
}

export type Review = {
  submissionId: string;
  projectId: string;
  stageName: string;
  by: string;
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
    supabase.from("submission").select("id, created_at, evidence_ids, note, by:profile(name)")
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
    sentAt: sub.data.created_at,
    note: sub.data.note,
    photos: await photos(ev.data),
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
  const { data, error } = await supabase.from("stage").select("project_id, project!inner(owner_id)")
    .eq("status", "submitted").eq("project.owner_id", me).order("position");
  if (error) throw error;
  return { count: data.length, projectId: data[0]?.project_id ?? null };
}
