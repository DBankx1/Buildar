import { EVIDENCE, signedPhotos } from "@/features/photos/repositories/photo-repository";
import { OVERVIEW_PHOTOS } from "@/features/photos/utils/photo-view";
import type { ProjectSummary } from "@/features/projects/types/project.types";
import { needsYou, summarise, type ProjectRow } from "@/features/projects/utils/project-summary";
import type { Place } from "@/features/site/repositories/places-repository";
import { supabase } from "@/infrastructure/supabase";

// Projects and memberships. Each function throws the Supabase error; show it with errorMessage.

/** True when someone added this person to a project (invites are accepted at sign-up, DM18). */
export async function wasInvited() {
  const { count, error } = await supabase.from("membership").select("id", { count: "exact", head: true })
    .is("ended_at", null).neq("role", "owner");
  if (error) throw error;
  return !!count;
}

export type Invite = {
  role: string;
  project: { name: string; address: string | null; owner: { name: string | null; city: string | null } | null };
};

/** The earliest project this person was invited to, for the welcome screen. */
export async function loadInvite(userId: string): Promise<Invite | null> {
  const { data, error } = await supabase.from("membership").select("role, project(name, address, owner:profile(name, city))")
    .eq("user_id", userId).is("ended_at", null).neq("role", "owner").order("created_at").limit(1).maybeSingle();
  if (error) throw error;
  return data?.project ? (data as Invite) : null;
}

/** Creates the project, or updates it when `id` is given. The creator becomes owner (DM: add_owner_membership). */
export async function saveProject(id: string | null, name: string, site?: Place) {
  const values = { name: name.trim(), ...(site && { address: site.address, address_lat: site.lat, address_lng: site.lng }) };
  const { data, error } = id
    ? await supabase.from("project").update(values).eq("id", id).select("id").single()
    : await supabase.from("project").insert(values).select("id").single();
  if (error) throw error;
  return data.id;
}

/** Invites the contractor by phone (stored format, see features/auth/utils/phone). The database allows it only after the owner's part of setup. */
export async function inviteContractor(projectId: string, phone: string) {
  const { error } = await supabase.from("invite").insert({ project_id: projectId, phone, role: "contractor" });
  if (error) throw error;
}

const PROJECT = `id, name, address, site_lat, budget_approved_at, drawings_approved_at,
  budget_agreed_at, budget_owner_agreed_at, budget_contractor_agreed_at,
  document(type), invite(role, cancelled_at, accepted_at, expires_at),
  stage(id, name, position, status, stage_budget(amount_kobo, offer_kobo, offer_by, agreed_at, question_by), expense(amount_kobo),
    issue(id, title, status, created_at, raiser:profile(name))),
  budget_alert(stage_id), payment(amount_kobo, contractor_status), document_request(state),
  membership(role, ended_at, profile(id, name, avatar_colour))`;

/** Every project this person is on, those needing them first. */
export async function listProjects(me: string): Promise<ProjectSummary[]> {
  const { data, error } = await supabase.from("project").select(PROJECT).order("created_at", { ascending: false }); // newest first
  if (error) throw error;
  const rows = data as unknown as ProjectRow[];
  if (!rows.length) return [];

  // shortcut: newest 100 photos across all projects, enough for one cover each; move to a view if owners run many busy sites.
  const ev = await supabase.from("evidence").select(EVIDENCE).eq("kind", "photo")
    .in("project_id", rows.map((r) => r.id)).order("created_at", { ascending: false }).limit(100);
  if (ev.error) throw ev.error;
  const latest = rows.flatMap((r) => ev.data.find((e) => e.project_id === r.id) ?? []);
  const covers = await signedPhotos(latest);

  const coverOf = (projectId: string) => covers.find((c) => c.id === latest.find((l) => l.project_id === projectId)?.id) ?? null;
  // Projects that need you first, then the rest; newest first within each (rows come newest first, and sort is stable).
  // Needing you is yes or no, not how much, so cards don't jump around as counts change.
  return rows.map((r) => summarise(r, me, coverOf(r.id))).sort((a, b) => Number(needsYou(b) > 0) - Number(needsYou(a) > 0));
}

/** One project with its newest site photos, newest first. */
export async function loadProject(id: string, me: string) {
  const [project, ev] = await Promise.all([
    supabase.from("project").select(PROJECT).eq("id", id).single(),
    supabase.from("evidence").select(EVIDENCE).eq("kind", "photo").eq("project_id", id)
      .order("created_at", { ascending: false }).limit(OVERVIEW_PHOTOS),
  ]);
  if (project.error) throw project.error;
  if (ev.error) throw ev.error;
  const recent = await signedPhotos(ev.data);
  return { project: summarise(project.data as unknown as ProjectRow, me, recent[0] ?? null), recent };
}
