// Where a project stands among its stages. Pure, so it runs under `node` in tests.

export type StageStatus = "not_started" | "in_progress" | "submitted" | "approved";

/** Where a project stands: the first stage not yet approved is the current one. */
export function progress<S extends { position: number; status: StageStatus }>(stages: S[]) {
  const sorted = [...stages].sort((a, b) => a.position - b.position);
  const approved = sorted.filter((s) => s.status === "approved").length;
  const at = sorted.findIndex((s) => s.status !== "approved");
  const index = at === -1 ? sorted.length - 1 : at;
  return {
    stages: sorted,
    current: sorted[index] as S | undefined,
    index,
    approved,
    total: sorted.length,
    percent: sorted.length ? Math.round((approved / sorted.length) * 100) : 0,
    next: sorted[index + 1] as S | undefined,
  };
}
