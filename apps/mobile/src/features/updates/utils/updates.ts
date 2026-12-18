// Turns activity events into the lines of the Updates tab. Pure, so it runs under `node` in tests;
// hence the relative imports with extensions.
import { budget, docs, site, updates as t } from "../../../strings.ts";
import { naira } from "../../../shared/utils/naira.ts";

export type FeedEvent = {
  id: string;
  type: string;
  at: string;
  projectId: string;
  project: string;
  actor: string | null;
  actorId: string | null;
  stage: string | null; // resolved by the loader from the event's stage or submission
  payload: { outcome?: string; amount_kobo?: number; title?: string; action?: string; contractor_status?: string; role?: string; threshold?: number;
    type?: string; allowed?: boolean; decision?: string; version?: number; kind?: string; stage_id?: string; both?: boolean; total_kobo?: number;
    from_address_m?: number | null; moved?: boolean };
};

export type UpdateKind = "stage" | "photo" | "issue" | "money" | "people" | "document" | "site";
export type ProjectTab = "overview" | "stages" | "issues" | "money" | "documents";
/** Where an update leads: the screen that shows the thing it is about. */
export type Target =
  | { pathname: "/project/[id]"; params: { id: string; tab: ProjectTab } }
  | { pathname: "/project/[id]/document"; params: { id: string; type: string } }
  | { pathname: "/project/[id]/review"; params: { id: string } }
  | { pathname: "/project/[id]/site"; params: { id: string } }
  | { pathname: "/project/[id]/budget"; params: { id: string; stage?: string } }
  | { pathname: "/team" };

export type Update = {
  id: string; kind: UpdateKind; tone: "approved" | "problem" | "waiting" | null;
  text: string; at: string; projectId: string; project: string;
  unread: boolean; // someone else did it after you last read Updates
  target: Target;
};

/** Who is reading, when they last read Updates (null: never), and their role on each project. */
export type Reader = { me: string; readAt: string | null; roles: Record<string, string> };

const KIND: Record<string, UpdateKind> = {
  stage_started: "stage", stage_submitted: "stage", stage_decided: "stage", evidence_posted: "photo", evidence_removed: "photo",
  issue_opened: "issue", issue_updated: "issue", member_joined: "people", member_left: "people",
  budget_note: "money", budget_agreed: "money", document_added: "document", document_asked: "document", document_shared: "document", document_reviewed: "document",
  site_pinned: "site",
};

/** One sentence for one event, or for `count` photos merged into one line. */
export function describe(e: FeedEvent, count = 1): string {
  const who = e.actor || t.someone;
  const stage = e.stage ?? t.aStage;
  const p = e.payload;
  const amount = naira(p.amount_kobo ?? 0);
  switch (e.type) {
    case "stage_started": return t.started(who, stage);
    case "stage_submitted": return t.submitted(who, stage);
    case "stage_decided": return p.outcome === "approved" ? t.approved(who, stage) : t.rejected(who, stage);
    case "evidence_posted": return e.stage ? t.photos(who, count, e.stage) : t.sitePhotos(who, count);
    case "evidence_removed": return t.photoRemoved(who, e.stage);
    case "issue_opened": return t.issueOpened(who, p.title ?? "");
    case "issue_updated": return t.issueUpdated(who, p.action ?? "");
    case "expense_recorded": return t.expense(who, amount, stage);
    case "payment_recorded": return t.payment(who, amount);
    case "payment_answered": return t.paymentAnswered(who, amount, p.contractor_status === "confirmed");
    case "budget_alert": return t.budgetAlert(e.stage, p.threshold ?? 0);
    case "member_joined": return t.joined(t.role[p.role ?? ""] ?? p.role ?? "");
    case "member_left": return t.left(t.role[p.role ?? ""] ?? p.role ?? "");
    case "budget_note": return budget.feedNote(who, p.kind ?? "", amount, stage);
    case "budget_agreed": return budget.feedAgreed(who, naira(p.total_kobo ?? 0), !!p.both);
    case "document_added": return docs.feedAdded(who, docs.name(p.type ?? ""), p.version ?? 1);
    case "document_asked": return docs.feedAsked(who, docs.name(p.type ?? ""));
    case "document_shared": return docs.feedShared(who, docs.name(p.type ?? ""), !!p.allowed);
    case "document_reviewed": return docs.feedReviewed(who, docs.name(p.type ?? ""), p.decision ?? "");
    case "site_pinned": return site.feed(who, p.from_address_m ?? null, !!p.moved);
    default: return "";
  }
}

const tone = (e: FeedEvent): Update["tone"] => {
  if (e.type === "stage_decided") return e.payload.outcome === "approved" ? "approved" : "problem";
  if (e.type === "stage_submitted" || e.type === "budget_alert" || e.type === "document_asked") return "waiting";
  if (e.type === "budget_note") return e.payload.kind === "agreed" ? "approved" : "waiting";
  if (e.type === "budget_agreed") return "approved";
  if (e.type === "document_reviewed") return e.payload.decision === "approved" ? "approved" : e.payload.decision === "rejected" ? "problem" : "waiting";
  if (e.type === "issue_opened" || (e.type === "payment_answered" && e.payload.contractor_status === "disputed")) return "problem";
  return null;
};

/** The screen that shows what an update is about. Tabs not built yet open Overview (the project screen decides). */
export function targetOf(e: FeedEvent, reader?: Reader): Target {
  const id = e.projectId;
  const tab = (t: ProjectTab): Target => ({ pathname: "/project/[id]", params: { id, tab: t } });
  const paper = e.payload.type ?? "";
  switch (e.type) {
    case "budget_note": return { pathname: "/project/[id]/budget", params: { id, ...(e.payload.stage_id ? { stage: e.payload.stage_id } : {}) } };
    case "budget_agreed": return { pathname: "/project/[id]/budget", params: { id } };
    case "document_added": case "document_reviewed": return { pathname: "/project/[id]/document", params: { id, type: paper } };
    case "document_shared": return e.payload.allowed ? { pathname: "/project/[id]/document", params: { id, type: paper } } : tab("documents");
    case "document_asked": return tab("documents");
    // Only the owner reviews, and never their own submission; everyone else sees the stage.
    case "stage_submitted":
      return reader?.roles[id] === "owner" && e.actorId !== reader.me ? { pathname: "/project/[id]/review", params: { id } } : tab("stages");
    case "stage_started": case "stage_decided": case "evidence_posted": case "evidence_removed": return tab("stages");
    case "issue_opened": case "issue_updated": return tab("issues");
    case "expense_recorded": case "payment_recorded": case "payment_answered": case "budget_alert": return tab("money");
    case "member_joined": case "member_left": return { pathname: "/team" };
    case "site_pinned": return { pathname: "/project/[id]/site", params: { id } };
    default: return tab("overview");
  }
}

// Both times come from the database in one format, where comparing the text compares the times.
const isUnread = (e: FeedEvent, r: Reader) => e.actorId !== r.me && (r.readAt === null || e.at > r.readAt);

/** Events newest first -> lines. A run of photos by one person of one stage becomes one line. */
export function toUpdates(events: FeedEvent[], reader?: Reader): Update[] {
  const out: Update[] = [];
  for (let i = 0; i < events.length; i++) {
    const e = events[i];
    let n = 1;
    while (e.type === "evidence_posted" && events[i + n]?.type === "evidence_posted"
      && events[i + n].actor === e.actor && events[i + n].stage === e.stage && events[i + n].projectId === e.projectId) n++;
    const text = describe(e, n);
    if (text) out.push({ id: e.id, kind: KIND[e.type] ?? "money", tone: tone(e), text, at: e.at, projectId: e.projectId, project: e.project,
      unread: !!reader && isUnread(e, reader), target: targetOf(e, reader) });
    i += n - 1;
  }
  return out;
}
