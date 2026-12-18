// The Overview's budget course: each stage's share of the budget and how much of it is spent. Pure, so it runs under `node`.

export type StageMoney = { id: string; budgetKobo: number; spentKobo: number };
export type Block = { id: string; share: number; filled: number; over: boolean; current: boolean };

/** Shares of the whole budget (they add up to 1), how full each stage is (0 to 1), and what's left overall (negative: over). */
export function budgetCourse(stages: StageMoney[], currentId: string | null) {
  const totalKobo = stages.reduce((n, s) => n + s.budgetKobo, 0);
  const spentKobo = stages.reduce((n, s) => n + s.spentKobo, 0);
  const blocks: Block[] = stages.map((s) => ({
    id: s.id,
    share: totalKobo ? s.budgetKobo / totalKobo : 0,
    filled: s.budgetKobo ? Math.min(1, s.spentKobo / s.budgetKobo) : s.spentKobo > 0 ? 1 : 0,
    over: s.spentKobo > s.budgetKobo,
    current: s.id === currentId,
  }));
  return { totalKobo, spentKobo, leftKobo: totalKobo - spentKobo, blocks };
}
