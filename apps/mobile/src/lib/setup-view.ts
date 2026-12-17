import type { ProjectSummary } from "@/lib/dashboard";
import { SECTIONS, setupStatus, STEPS } from "@/lib/setup";
import { budget, projectSetup as t } from "@/strings";

// Setup as each person sees it: the facts from lib/setup, put in their words for the card and Overview.

const ALL_TYPES = new Set(Object.values(SECTIONS).flatMap((s) => s.slots.map((x) => x.type)));

/** Where setup stands for this person. */
export function setupFor(p: ProjectSummary) {
  const contractor = p.team.find((m) => m.role === "contractor") ?? null;
  // Only the owner sees the land papers. Anyone else seeing a contractor on the project knows the owner's
  // part is done, because the database lets a contractor be invited only after it.
  const facts = p.role !== "owner" && contractor ? { ...p.setup, types: ALL_TYPES } : p.setup;
  return {
    ...setupStatus(facts),
    contractor,
    contractorLabel: contractor?.name || t.yourContractor,
    owner: p.team.find((m) => m.role === "owner")?.name ?? "",
    asked: p.setup.contractorAsked,
  };
}

/** Overview shows the build, not setup: setup is done, or the owner's part is and the contractor is asked (PRODUCT D40). */
export function isBuilding(p: ProjectSummary) {
  const s = setupFor(p);
  return s.complete || (p.role === "owner" && s.ownerDone && s.asked);
}

/** The home card's setup face, or null once the project is set up. */
export function setupCard(p: ProjectSummary) {
  const s = setupFor(p);
  if (s.complete) return null;
  const base = { states: STEPS.map((k) => s.states[k]), footingLabel: t.footingLabel(s.done), title: t.cardTitle(s.done) };
  const act = (chip: string, line: string) => ({ ...base, chip, line, waitingOnOthers: false, neutral: false });

  if (p.role === "owner") {
    if (!s.ownerDone) return act(t.chipSetUp, t.next(t.step[s.next ?? "budget"]));
    if (!s.asked) return act(t.chipSetUp, t.inviteNext);
    const line = !s.contractor ? t.joining : !p.setup.drawingsApproved ? t.checking(s.contractorLabel) : t.agreeingBudget(s.contractorLabel);
    return { ...act(t.chipWaiting(s.contractorLabel), line), waitingOnOthers: true };
  }
  if (p.role === "contractor" && s.ownerDone) {
    return p.setup.drawingsApproved ? act(budget.chipBudget, t.agreeingBudget(s.owner)) : act(t.chipDrawings, t.checkDrawings);
  }
  return { ...act(t.chipBeingSetUp, t.ownerBusy(s.owner)), waitingOnOthers: true, neutral: true };
}
