import type { ProjectSummary } from "@/features/projects/types/project.types";
import { SECTIONS, setupStatus, STEPS } from "@/features/setup/utils/setup";
import { projectSetup as t, site } from "@/strings";

// Setup as each person sees it: the facts from setup/utils/setup, put in their words for the card and Overview.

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

/** Overview shows the build once the project is set up (PRODUCT D40); what is still open shows as notes above it. */
export const isBuilding = (p: ProjectSummary) => setupFor(p).complete;

/** The home card's setup face, or null once the project is set up. */
export function setupCard(p: ProjectSummary) {
  const s = setupFor(p);
  if (s.complete) return null;
  // Once the owner's part is in, the last steps are the contractor joining and marking the site.
  const base = { states: STEPS.map((k) => s.states[k]), footingLabel: t.footingLabel(s.done), title: s.ownerDone ? t.cardTitleAlmost : t.cardTitle(s.done) };
  const act = (chip: string, line: string) => ({ ...base, chip, line, waitingOnOthers: false, neutral: false });

  if (p.role === "owner") {
    if (!s.ownerDone) return act(t.chipSetUp, t.next(t.step[s.next ?? "budget"]));
    if (!s.asked) return act(t.chipSetUp, t.inviteNext);
    return { ...act(t.chipWaiting(s.contractorLabel), s.contractor ? site.marking(s.contractorLabel) : t.joining), waitingOnOthers: true };
  }
  if (p.role === "contractor" && s.ownerDone) return act(site.chip, site.cardLine); // not complete: only the site is left
  return { ...act(t.chipBeingSetUp, t.ownerBusy(s.owner)), waitingOnOthers: true, neutral: true };
}
