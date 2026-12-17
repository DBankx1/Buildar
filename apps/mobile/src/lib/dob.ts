// "02/04/1985" (day first, as in Nigeria and the UK) -> "1985-04-02"; "" -> null; anything else -> undefined.
export function toDob(text: string): string | null | undefined {
  const value = text.trim();
  if (!value) return null;
  const m = value.match(/^(\d{1,2})\D(\d{1,2})\D(\d{4})$/);
  if (!m) return undefined;
  const [day, month, year] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCDate() !== day || date.getUTCMonth() !== month - 1 || year < 1900 || date > new Date()) return undefined;
  return date.toISOString().slice(0, 10);
}

export const isEmail = (s: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s.trim()); // same rule as the database

// The date of birth is kept as "DD/MM/YYYY" text, typed in three parts; a part left empty fails toDob.
export function splitDob(dob: string) {
  const [day = "", month = "", year = ""] = dob.split("/");
  return { day, month, year };
}
export const joinDob = (day: string, month: string, year: string) => (day || month || year ? `${day}/${month}/${year}` : "");

// "1985-04-02" -> "02/04/1985", for showing a saved date in the field.
export const fromIsoDate = (iso?: string | null) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "");
