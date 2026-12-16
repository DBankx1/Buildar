// Turns activity events into the lines of the Updates tab. Pure, so it runs under `node` in tests;
// hence the relative imports with extensions.
import { updates as t } from "../strings.ts";
import { naira } from "./progress.ts";

export type FeedEvent = {
  id: string;
  type: string;
  at: string;
  projectId: string;
  project: string;
  actor: string | null;
  stage: string | null; // resolved by the loader from the event's stage or submission
  payload: { outcome?: string; amount_kobo?: number; title?: string; action?: string; contractor_status?: string; role?: string; threshold?: number };
};

export type UpdateKind = "stage" | "photo" | "issue" | "money" | "people";
export type Update = {
  id: string; kind: UpdateKind; tone: "approved" | "problem" | "waiting" | null;
  text: string; at: string; projectId: string; project: string;
};

const KIND: Record<string, UpdateKind> = {
  stage_started: "stage", stage_submitted: "stage", stage_decided: "stage", evidence_posted: "photo",
  issue_opened: "issue", issue_updated: "issue", member_joined: "people", member_left: "people",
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
    case "evidence_posted": return t.photos(who, count, stage);
    case "issue_opened": return t.issueOpened(who, p.title ?? "");
    case "issue_updated": return t.issueUpdated(who, p.action ?? "");
    case "expense_recorded": return t.expense(who, amount, stage);
    case "payment_recorded": return t.payment(who, amount);
    case "payment_answered": return t.paymentAnswered(who, amount, p.contractor_status === "confirmed");
    case "budget_alert": return t.budgetAlert(e.stage, p.threshold ?? 0);
    case "member_joined": return t.joined(t.role[p.role ?? ""] ?? p.role ?? "");
    case "member_left": return t.left(t.role[p.role ?? ""] ?? p.role ?? "");
    default: return "";
  }
}

const tone = (e: FeedEvent): Update["tone"] => {
  if (e.type === "stage_decided") return e.payload.outcome === "approved" ? "approved" : "problem";
  if (e.type === "stage_submitted" || e.type === "budget_alert") return "waiting";
  if (e.type === "issue_opened" || (e.type === "payment_answered" && e.payload.contractor_status === "disputed")) return "problem";
  return null;
};

/** Events newest first -> lines. A run of photos by one person of one stage becomes one line. */
export function toUpdates(events: FeedEvent[]): Update[] {
  const out: Update[] = [];
  for (let i = 0; i < events.length; i++) {
    const e = events[i];
    let n = 1;
    while (e.type === "evidence_posted" && events[i + n]?.type === "evidence_posted"
      && events[i + n].actor === e.actor && events[i + n].stage === e.stage && events[i + n].projectId === e.projectId) n++;
    const text = describe(e, n);
    if (text) out.push({ id: e.id, kind: KIND[e.type] ?? "money", tone: tone(e), text, at: e.at, projectId: e.projectId, project: e.project });
    i += n - 1;
  }
  return out;
}
