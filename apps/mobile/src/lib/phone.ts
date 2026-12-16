// Turns what people type (0701 257 0681, +234 701..., 2347012570681) into the
// stored format: country code, no '+'. Returns null if it isn't a Nigerian mobile number.
// shortcut: Nigeria only, widen when diaspora owners need foreign numbers.
export function toPhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  const local = digits.startsWith("234") ? digits.slice(3) : digits.replace(/^0/, "");
  return /^[789]\d{9}$/.test(local) ? `234${local}` : null;
}

// 2347012570681 -> +234 701 257 0681, with no-break spaces so the number never splits across lines.
export const showPhone = (p = "") => [`+${p.slice(0, 3)}`, p.slice(3, 6), p.slice(6, 9), p.slice(9)].join("\u00A0");
