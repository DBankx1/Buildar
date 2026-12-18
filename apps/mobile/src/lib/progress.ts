// Pure helpers for the dashboard: stage progress, money and evidence labels. No Supabase here.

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

/** ₦21.4m, ₦850k, ₦500. Amounts are stored in kobo. */
export function naira(kobo: number) {
  const n = kobo / 100;
  const short = (v: number, unit: string) => `₦${Number(v.toFixed(v < 100 ? 1 : 0))}${unit}`;
  if (Math.abs(n) >= 1e6) return short(n / 1e6, "m");
  if (Math.abs(n) >= 1e3) return short(n / 1e3, "k");
  return `₦${Math.round(n)}`;
}

// A photo within about 100 m of the pinned site counts as on site (DESIGN UI14).
export const ON_SITE_M = 100;
export const onSite = (distanceM: number | null) => distanceM !== null && distanceM <= ON_SITE_M;

/** "2.3 km" or "450 m". */
export function distance(m: number) {
  return m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m)} m`;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad = (n: number) => String(n).padStart(2, "0");

/** "Today 10:42", "Mon 16:05" within the week, else "12 Dec". Server time, shown in the phone's zone. */
export function when(iso: string, now = new Date()) {
  const d = new Date(iso);
  const clock = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (d.getTime() >= startOfToday) return `Today ${clock}`;
  if (d.getTime() >= startOfToday - 6 * 864e5) return `${DAYS[d.getDay()]} ${clock}`;
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** "14:25" in the phone's zone. */
export const clock = (iso: string) => { const d = new Date(iso); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

/** The day a photo was taken: "Today", "Yesterday", else "Wed 16 Dec". */
export function day(iso: string, now = new Date()) {
  const d = new Date(iso);
  const days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}
