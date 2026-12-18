import { budgetGlance, stageSettled, turnsFor } from "@/features/budget/utils/budget-rules";
import type { Photo } from "@/features/photos/types/photo.types";
import type { ProjectSummary } from "@/features/projects/types/project.types";
import type { StageStatus } from "@/features/projects/utils/progress";
import { sectionDone } from "@/features/setup/utils/setup";

// Turns a project row (the PROJECT select in project-repository) into what the screens show.

export type ProjectRow = {
  id: string; name: string; address: string | null; site_lat: number | null; budget_approved_at: string | null; drawings_approved_at: string | null;
  budget_agreed_at: string | null; budget_owner_agreed_at: string | null; budget_contractor_agreed_at: string | null;
  document: { type: string }[];
  invite: { role: string; cancelled_at: string | null; accepted_at: string | null; expires_at: string }[];
  stage: { id: string; name: string; position: number; status: string;
    stage_budget: { amount_kobo: number; offer_kobo: number | null; offer_by: string | null; agreed_at: string | null; question_by: string | null }[];
    expense: { amount_kobo: number }[];
    issue: { id: string; title: string; status: string; created_at: string; raiser: { name: string | null } | null }[] }[];
  budget_alert: { stage_id: string | null }[];
  payment: { amount_kobo: number; contractor_status: string }[];
  document_request: { state: string }[];
  membership: { role: string; ended_at: string | null; profile: { id: string; name: string | null; avatar_colour: string | null } | null }[];
};

const sum = (rows: { amount_kobo: number }[]) => rows.reduce((t, r) => t + r.amount_kobo, 0);

export function summarise(row: ProjectRow, me: string, photo: Photo | null): ProjectSummary {
  const stages = row.stage.map((s) => ({
    id: s.id, name: s.name, position: s.position, status: s.status as StageStatus,
    budgetKobo: sum(s.stage_budget), spentKobo: sum(s.expense),
  }));
  const building = new Set(stages.filter((s) => s.status !== "approved").map((s) => s.id));
  const team = row.membership.filter((m) => !m.ended_at && m.profile)
    .map((m) => ({ id: m.profile!.id, name: m.profile!.name ?? "", role: m.role, colour: m.profile!.avatar_colour }));
  const role = team.find((p) => p.id === me)?.role ?? "viewer";
  const lines = row.stage.flatMap((s) => s.stage_budget.map((b) => ({
    stageId: s.id, name: s.name, amountKobo: b.amount_kobo, offerKobo: b.offer_kobo ?? b.amount_kobo,
    offerBy: b.offer_by, agreedAt: b.agreed_at, questionBy: b.question_by, notes: [],
  })));
  const signedByMe = role === "owner" ? !!row.budget_owner_agreed_at : !!row.budget_contractor_agreed_at;
  const signedByThem = role === "owner" ? !!row.budget_contractor_agreed_at : !!row.budget_owner_agreed_at;
  const contractorOn = team.some((m) => m.role === "contractor");
  const now = [...stages].sort((a, b) => a.position - b.position).find((s) => s.status !== "approved");
  const settled = stageSettled(lines, now?.id ?? null, me); // the stage being built has its budget: nothing waits on anyone
  const glance = budgetGlance(lines, me, role, contractorOn, !!row.budget_agreed_at, { mine: signedByMe, theirs: signedByThem });
  return {
    id: row.id, name: row.name, address: row.address,
    role,
    stages, photo,
    reviews: stages.filter((s) => s.status === "submitted").length,
    alerts: row.budget_alert.filter((a) => a.stage_id && building.has(a.stage_id)).length,
    disputes: row.payment.filter((p) => p.contractor_status === "disputed").length,
    docAsks: row.document_request.filter((r) => r.state === "asked").length,
    openIssues: row.stage.flatMap((s) => s.issue).filter((i) => i.status === "open")
      .map((i) => ({ id: i.id, title: i.title, raisedBy: i.raiser?.name ?? "", raisedAt: i.created_at }))
      .sort((a, b) => b.raisedAt.localeCompare(a.raisedAt)),
    pendingPaymentKobo: sum(row.payment.filter((p) => p.contractor_status === "pending")),
    budgetTurns: (role === "owner" || role === "contractor") && contractorOn && !settled
      ? turnsFor(lines, me, !!row.budget_agreed_at, signedByMe) : 0,
    budget: settled ? { ...glance, act: false } : glance,
    team,
    // After the site is marked: one job at a time (DESIGN UI23).
    drawingsTurn: role === "contractor" && row.site_lat !== null && !row.drawings_approved_at && sectionDone("drawings", new Set(row.document.map((d) => d.type))),
    sitePinned: row.site_lat !== null,
    setup: {
      budgetApproved: !!row.budget_approved_at,
      budgetAgreed: !!row.budget_agreed_at || settled,
      drawingsApproved: !!row.drawings_approved_at,
      // Invites are visible to the owner only (RLS); everyone else sees the contractor once they join.
      sitePinned: row.site_lat !== null,
      contractorAsked: team.some((m) => m.role === "contractor") || row.invite.some((i) => i.role === "contractor"
        && !i.cancelled_at && (!!i.accepted_at || Date.parse(i.expires_at) > Date.now())),
      types: new Set(row.document.map((d) => d.type)),
    },
  };
}

/** What needs this person now: for the owner reviews, budget alerts, disputed payments and requests for papers;
 * for the owner and the contractor, their turns in the budget agreement; for the contractor, marking the site and the drawings. */
export const needsYou = (p: ProjectSummary) => (p.role === "owner" ? p.reviews + p.alerts + p.disputes + p.docAsks : 0) + p.budgetTurns
  + (p.role === "contractor" && !p.sitePinned ? 1 : 0) + (p.drawingsTurn ? 1 : 0);
