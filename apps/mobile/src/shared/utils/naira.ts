// Naira amounts. Stored in kobo everywhere; shown short on glances and exact where people agree to them.

/** ₦21.4m, ₦850k, ₦500. Amounts are stored in kobo. */
export function naira(kobo: number) {
  const n = kobo / 100;
  const short = (v: number, unit: string) => `₦${Number(v.toFixed(v < 100 ? 1 : 0))}${unit}`;
  if (Math.abs(n) >= 1e6) return short(n / 1e6, "m");
  if (Math.abs(n) >= 1e3) return short(n / 1e3, "k");
  return `₦${Math.round(n)}`;
}

/** "48,000,000" from kobo: the amount typed into a field. */
export const nairaDigits = (kobo: number) => Math.round(kobo / 100).toLocaleString("en-NG");
/** "₦48,000,000": an exact amount, for anything people agree to. */
export const nairaExact = (kobo: number) => `₦${nairaDigits(kobo)}`;
/** Whatever was typed ("₦48,000,000", "48m" is not supported), read as whole naira, in kobo. */
export const koboFrom = (typed: string) => Number(typed.replace(/\D/g, "").slice(0, 13) || 0) * 100;
