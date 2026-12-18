import { auth as t } from "@/strings";

// Supabase errors in the app's own words (DESIGN UI16).
export function errorMessage(error: unknown, wrongCode?: string) {
  const e = (error ?? {}) as { message?: string; status?: number; name?: string };
  if (e.status === 429) return t.tooMany;
  if (e.name === "AuthRetryableFetchError" || /network|fetch/i.test(e.message ?? "")) return t.offline;
  return wrongCode ?? t.failed;
}
