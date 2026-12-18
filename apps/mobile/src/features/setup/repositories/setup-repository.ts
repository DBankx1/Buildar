import { supabase } from "@/infrastructure/supabase";

// Setup's writes and the budget screen's data (PRODUCT D40). Each function throws the Supabase error.

/** The owner's proposal: every stage's amount in one step; the database checks the amounts (migrations 10, 14). */
export async function approveBudget(projectId: string, amountsKobo: number[]) {
  const { error } = await supabase.rpc("approve_budget", { p_project: projectId, p_amounts: amountsKobo });
  if (error) throw error;
}

/** The contractor's approval of the drawings, which finishes setup. */
export async function approveDrawings(projectId: string) {
  const { error } = await supabase.rpc("approve_drawings", { p_project: projectId });
  if (error) throw error;
}
