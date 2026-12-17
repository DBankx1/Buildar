// Project setup rules (PRODUCT D40). No Supabase here.
// The sections and "needed" papers mirror migration 10 (document_section, owner_setup_done): change both.

export type SectionKey = "ownership" | "survey" | "drawings" | "permits";
export type StepKey = "budget" | SectionKey;
/** required: this paper must be in. any: at least one paper of the section. optional: if it applies. */
export type Need = "required" | "any" | "optional";
/** Who sees a section besides the owner: nobody, the contractor, or the contractor who also approves it. */
export type Seen = "owner" | "contractor" | "approves";
/** todo: the owner still has work. added: the owner's part is in. waiting: on the contractor. */
export type StepState = "todo" | "added" | "waiting" | "done";

export const SECTIONS: Record<SectionKey, { seen: Seen; slots: { type: string; need: Need }[] }> = {
  ownership: { seen: "owner", slots: [
    { type: "purchase_record", need: "any" },
    { type: "deed_of_assignment", need: "any" },
    { type: "c_of_o", need: "any" },
  ] },
  survey: { seen: "owner", slots: [
    { type: "survey_plan", need: "required" },
    { type: "soil_test", need: "optional" },
  ] },
  drawings: { seen: "approves", slots: [
    { type: "architectural_drawings", need: "required" },
    { type: "structural_drawings", need: "required" },
    { type: "mep_drawings", need: "optional" },
  ] },
  permits: { seen: "contractor", slots: [
    { type: "building_approval", need: "required" },
    { type: "fee_receipts", need: "optional" },
    { type: "environmental_clearance", need: "optional" },
  ] },
};

export const STEPS: StepKey[] = ["budget", "ownership", "survey", "drawings", "permits"];

export type SetupFacts = {
  budgetApproved: boolean; // the owner proposed it
  budgetAgreed: boolean; // both held to agree it (PRODUCT D42)
  drawingsApproved: boolean; // the contractor's approval, which finishes setup
  contractorAsked: boolean; // invited or already on the project
  types: ReadonlySet<string>; // document types in the project
};

export function sectionDone(key: SectionKey, types: ReadonlySet<string>) {
  const { slots } = SECTIONS[key];
  const any = slots.filter((s) => s.need === "any");
  if (any.length && !any.some((s) => types.has(s.type))) return false;
  return slots.every((s) => s.need !== "required" || types.has(s.type));
}

export function stepState(key: StepKey, f: SetupFacts): StepState {
  if (key === "budget") return !f.budgetApproved ? "todo" : f.budgetAgreed ? "done" : f.contractorAsked ? "waiting" : "added";
  if (!sectionDone(key, f.types)) return "todo";
  if (key === "drawings" && !f.drawingsApproved) return f.contractorAsked ? "waiting" : "added";
  return "done";
}

/** Where setup stands. Approved drawings and an agreed budget finish it: the database allows both only after the owner's part. */
export function setupStatus(f: SetupFacts) {
  const states = Object.fromEntries(STEPS.map((k) => [k, stepState(k, f)])) as Record<StepKey, StepState>;
  return {
    states,
    complete: f.drawingsApproved && f.budgetAgreed,
    ownerDone: STEPS.every((k) => states[k] !== "todo"),
    done: STEPS.filter((k) => states[k] === "done").length,
    next: STEPS.find((k) => states[k] === "todo"),
  };
}

// Suggested share of the budget per template stage (PRODUCT D10), in percent.
// shortcut: keyed by the template's stage names; stages the owner renamed share the average. Move to the template table if owners edit stages.
const SHARE: Record<string, number> = {
  "Site clearing": 2, "Setting out": 2, Foundation: 12, DPC: 4, "Blockwork to lintel": 10, Lintel: 4,
  "Blockwork to roof": 8, "Decking / slab": 14, Roofing: 12, Plastering: 8, "Electrical and plumbing": 10, Finishing: 14,
};
const STEP_KOBO = 100_000; // round each line to ₦1,000

/** Splits a total across stages by the suggested shares. Lines always add up: the last stage takes the rounding. */
export function splitBudget(totalKobo: number, stageNames: string[]): number[] {
  if (!stageNames.length) return [];
  const known = Object.values(SHARE);
  const fallback = known.reduce((a, b) => a + b, 0) / known.length;
  const weights = stageNames.map((n) => SHARE[n] ?? fallback);
  const sum = weights.reduce((a, b) => a + b, 0);
  const lines = weights.map((w) => Math.round((totalKobo * w) / sum / STEP_KOBO) * STEP_KOBO);
  lines[lines.length - 1] += totalKobo - lines.reduce((a, b) => a + b, 0);
  return lines;
}

/** "48,000,000" from kobo: the amount typed into a field. */
export const nairaDigits = (kobo: number) => Math.round(kobo / 100).toLocaleString("en-NG");
/** "₦48,000,000": an exact amount, for anything people agree to. */
export const nairaExact = (kobo: number) => `₦${nairaDigits(kobo)}`;
/** Whatever was typed ("₦48,000,000", "48m" is not supported), read as whole naira, in kobo. */
export const koboFrom = (typed: string) => Number(typed.replace(/\D/g, "").slice(0, 13) || 0) * 100;
