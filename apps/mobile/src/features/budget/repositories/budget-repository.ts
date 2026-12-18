import type { BudgetLine, NoteKind } from "@/features/budget/utils/budget-rules";
import { supabase } from "@/infrastructure/supabase";

// The budget agreement's data (PRODUCT D42, DM40). Each function throws the Supabase error.

export type BudgetDeal = {
  role: string; // the reader's role on the project
  owner: { id: string; name: string; colour: string } | null;
  contractor: { id: string; name: string; colour: string } | null;
  stages: { id: string; name: string }[];
  lines: BudgetLine[]; // empty until the owner proposes
  proposedAt: string | null;
  signed: { owner: string | null; contractor: string | null }; // each person's hold to agree the whole budget
  agreedAt: string | null;
};

/** The project's budget, every stage's amount and what was said about it. */
export async function loadDeal(projectId: string, me: string): Promise<BudgetDeal> {
  const [project, notes] = await Promise.all([
    supabase.from("project").select(`budget_approved_at, budget_owner_agreed_at, budget_contractor_agreed_at, budget_agreed_at,
      stage(id, name, position, stage_budget(amount_kobo, offer_kobo, offer_by, agreed_at, question_by)),
      membership(role, ended_at, profile(id, name, avatar_colour))`).eq("id", projectId).single(),
    supabase.from("budget_note").select("stage_id, author_id, kind, amount_kobo, body, created_at")
      .eq("project_id", projectId).order("created_at"),
  ]);
  if (project.error) throw project.error;
  if (notes.error) throw notes.error;
  const p = project.data;
  const people = p.membership.filter((m) => !m.ended_at && m.profile);
  const person = (role: string) => {
    const m = people.find((x) => x.role === role);
    return m?.profile ? { id: m.profile.id, name: m.profile.name ?? "", colour: m.profile.avatar_colour } : null;
  };
  const stages = [...p.stage].sort((a, b) => a.position - b.position);
  return {
    role: people.find((m) => m.profile?.id === me)?.role ?? "viewer",
    owner: person("owner"),
    contractor: person("contractor"),
    stages: stages.map((s) => ({ id: s.id, name: s.name })),
    lines: stages.flatMap((s) => {
      const b = s.stage_budget[0];
      if (!b) return [];
      return [{
        stageId: s.id, name: s.name, amountKobo: b.amount_kobo, offerKobo: b.offer_kobo ?? b.amount_kobo,
        offerBy: b.offer_by, agreedAt: b.agreed_at, questionBy: b.question_by,
        notes: notes.data.filter((n) => n.stage_id === s.id).map((n) => ({
          by: n.author_id, kind: n.kind as NoteKind, amountKobo: n.amount_kobo, body: n.body, at: n.created_at,
        })),
      }];
    }),
    proposedAt: p.budget_approved_at,
    signed: { owner: p.budget_owner_agreed_at, contractor: p.budget_contractor_agreed_at },
    agreedAt: p.budget_agreed_at,
  };
}

/** Say yes to the other person's amount for a stage. */
export async function agreeStage(stageId: string) {
  const { error } = await supabase.rpc("agree_budget_stage", { p_stage: stageId });
  if (error) throw error;
}

/** Put another amount on the table for a stage, with the reason. */
export async function suggestAmount(stageId: string, amountKobo: number, reason: string) {
  const { error } = await supabase.rpc("suggest_budget_amount", { p_stage: stageId, p_amount: amountKobo, p_reason: reason });
  if (error) throw error;
}

/** Ask about a stage, or answer the other person's question. */
export async function askAbout(stageId: string, text: string) {
  const { error } = await supabase.rpc("ask_about_budget", { p_stage: stageId, p_text: text });
  if (error) throw error;
}

/** Hold to agree the whole budget; agreed once both have. */
export async function agreeBudget(projectId: string) {
  const { error } = await supabase.rpc("agree_budget", { p_project: projectId });
  if (error) throw error;
}
