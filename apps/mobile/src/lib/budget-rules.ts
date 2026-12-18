// The budget agreement's rules (PRODUCT D42), mirroring migration 14: change both. Pure, so it runs under `node`.

export type NoteKind = "proposed" | "suggested" | "agreed" | "asked" | "answered";
export type BudgetNote = { by: string; kind: NoteKind; amountKobo: number | null; body: string | null; at: string };
export type BudgetLine = {
  stageId: string;
  name: string;
  amountKobo: number; // agreed, or the proposal until the first agreement; what spending is measured against
  offerKobo: number; // on the table
  offerBy: string | null;
  agreedAt: string | null;
  questionBy: string | null;
  notes: BudgetNote[];
};
/** agreed, yours (waiting on you), theirs (waiting on the other person). */
export type LineState = "agreed" | "yours" | "theirs";

/** Whose move it is on one stage. An open question waits on whoever didn't ask it, even on an agreed stage. */
export function lineState(l: Pick<BudgetLine, "agreedAt" | "questionBy" | "offerBy">, me: string): LineState {
  if (l.questionBy) return l.questionBy === me ? (l.agreedAt ? "agreed" : "theirs") : "yours";
  if (l.agreedAt) return "agreed";
  return l.offerBy === me ? "theirs" : "yours";
}

/** The amount a stage stands at: once agreed (or the whole budget is), the agreed amount; before, what's on the table. */
export const shownKobo = (l: BudgetLine, budgetAgreed: boolean) => (l.agreedAt || budgetAgreed ? l.amountKobo : l.offerKobo);

/** The whole budget at a glance for one person. */
export function dealOf(lines: BudgetLine[], me: string, budgetAgreed: boolean, signedByMe: boolean) {
  const states = lines.map((l) => lineState(l, me));
  const count = (s: LineState) => states.filter((x) => x === s).length;
  const allAgreed = lines.length > 0 && lines.every((l) => l.agreedAt);
  return {
    states,
    agreed: lines.filter((l) => l.agreedAt).length,
    yours: count("yours"),
    theirs: count("theirs"),
    totalKobo: lines.reduce((n, l) => n + shownKobo(l, budgetAgreed), 0),
    proposedKobo: lines.reduce((n, l) => n + (l.notes.find((x) => x.kind === "proposed")?.amountKobo ?? l.amountKobo), 0),
    latestKobo: lines.reduce((n, l) => n + l.offerKobo, 0),
    canHold: allAgreed && !budgetAgreed && !signedByMe,
    open: lines.filter((l) => !l.agreedAt).length, // after the agreement: changes not yet agreed
  };
}

/** The budget may be agreed stage by stage or all at once: once the stage being built is agreed, nothing about it needs anyone. */
export function stageSettled(lines: BudgetLine[], stageId: string | null, me: string) {
  const line = lines.find((l) => l.stageId === stageId);
  return !!line && lineState(line, me) === "agreed";
}

/** How many things wait on this person: stages, plus the hold once every stage is agreed. */
export function turnsFor(lines: BudgetLine[], me: string, budgetAgreed: boolean, signedByMe: boolean) {
  const d = dealOf(lines, me, budgetAgreed, signedByMe);
  return d.yours + (d.canHold ? 1 : 0);
}

export type SuggestionProblem = "noAmount" | "theirAmount" | "agreedAmount" | "noReason";

/** Why the database would refuse this suggestion, so the editor can say so first (suggest_budget_amount). */
export function checkSuggestion(l: BudgetLine, me: string, amountKobo: number, reason: string, alone: boolean): SuggestionProblem | null {
  if (amountKobo <= 0) return "noAmount";
  if (!l.agreedAt && l.offerBy !== me && amountKobo === l.offerKobo) return "theirAmount";
  if (l.agreedAt && amountKobo === l.amountKobo) return "agreedAmount";
  if (!alone && reason.trim().length < 8) return "noReason";
  return null;
}

/** The amount a suggestion is measured against: the agreed amount, else what's on the table. */
export const baseKobo = (l: BudgetLine) => (l.agreedAt ? l.amountKobo : l.offerKobo);

/** An amount moved by a percentage, rounded to ₦10,000. */
export const stepKobo = (kobo: number, percent: number) => Math.round((kobo * (1 + percent / 100)) / 1_000_000) * 1_000_000;

export type BudgetPhase = "unset" | "proposed" | "agreeing" | "signing" | "agreed";
/** One block per stage on the budget card: `proposed` before the contractor joins. */
export type BudgetSlab = LineState | "proposed";
/** What happens next, for whoever is looking. The kinds that start with `your` (and `hold`, `propose`) wait on them. */
export type BudgetNext =
  | { kind: "propose" } | { kind: "awaitContractor" }
  | { kind: "yourStages"; n: number } | { kind: "theirStages"; n: number }
  | { kind: "hold"; theyHeld: boolean } | { kind: "awaitHold" }
  | { kind: "yourChanges"; n: number; stage: string } | { kind: "theirChanges"; n: number }
  | { kind: "following" } | { kind: "agreed" };
export type BudgetGlance = { phase: BudgetPhase; totalKobo: number; agreed: number; slabs: BudgetSlab[]; next: BudgetNext; act: boolean };

const ACTS = new Set<BudgetNext["kind"]>(["propose", "yourStages", "hold", "yourChanges"]);

/** The budget at a glance for the Money tab's card (PRODUCT D42). Viewers follow along and never have a turn. */
export function budgetGlance(lines: BudgetLine[], me: string, role: string, contractorOn: boolean,
  budgetAgreed: boolean, signed: { mine: boolean; theirs: boolean }): BudgetGlance {
  const party = role === "owner" || role === "contractor";
  const d = dealOf(lines, me, budgetAgreed, signed.mine);
  // a viewer has no turn: whatever isn't agreed waits on the two people agreeing it
  const states = party ? d.states : lines.map((l) => (lineState(l, me) === "agreed" ? "agreed" : "theirs") as LineState);
  const theirs = states.filter((s) => s === "theirs").length;
  const glance = (phase: BudgetPhase, next: BudgetNext, slabs: BudgetSlab[] = states) =>
    ({ phase, totalKobo: d.totalKobo, agreed: d.agreed, slabs, next, act: ACTS.has(next.kind) });

  if (!lines.length) return glance("unset", role === "owner" ? { kind: "propose" } : { kind: "awaitContractor" }, []);
  if (!contractorOn) return glance("proposed", { kind: "awaitContractor" }, lines.map(() => "proposed"));
  if (budgetAgreed) {
    const mine = lines.filter((_, i) => states[i] === "yours");
    if (party && mine.length) return glance("agreed", { kind: "yourChanges", n: mine.length, stage: mine[0].name });
    return glance("agreed", theirs ? { kind: "theirChanges", n: theirs } : { kind: "agreed" });
  }
  if (lines.every((l) => l.agreedAt)) {
    if (!party) return glance("signing", { kind: "following" });
    return glance("signing", signed.mine ? { kind: "awaitHold" } : { kind: "hold", theyHeld: signed.theirs });
  }
  if (!party) return glance("agreeing", { kind: "following" });
  return glance("agreeing", d.yours ? { kind: "yourStages", n: d.yours } : { kind: "theirStages", n: d.theirs });
}
