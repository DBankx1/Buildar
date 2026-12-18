import type { BudgetGlance } from "@/features/budget/utils/budget-rules";
import type { Photo } from "@/features/photos/types/photo.types";
import type { StageStatus } from "@/features/projects/utils/progress";
import type { SetupFacts } from "@/features/setup/utils/setup";

// Money arrays come back empty for anyone without money access (RLS, DM10), so a budget of 0 means "don't show money".

export type Stage = { id: string; name: string; position: number; status: StageStatus; budgetKobo: number; spentKobo: number };
export type Person = { id: string; name: string; role: string; colour: string | null };
export type Issue = { id: string; title: string; stage: string; raisedBy: string; raisedAt: string };

export type ProjectSummary = {
  id: string;
  name: string;
  address: string | null;
  role: string;
  stages: Stage[];
  photo: Photo | null;
  reviews: number; // stages waiting for the owner's decision
  alerts: number; // budget alerts on stages still being built
  disputes: number; // payments the contractor disputed
  docAsks: number; // people asking the owner to see a paper
  openIssues: Issue[];
  pendingPaymentKobo: number;
  budgetTurns: number; // stages, or the final hold, waiting on this person in the budget agreement (D42)
  drawingsTurn: boolean; // the contractor has the drawings to approve: open after setup, not part of it (D40)
  budget: BudgetGlance; // the Money tab's budget card
  team: Person[];
  setup: SetupFacts;
  sitePinned: boolean; // the contractor has marked the exact site (DM43)
};
