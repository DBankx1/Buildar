import { fromIsoDate, isEmail, toDob } from "@/features/account/utils/dob";
import { supabase } from "@/infrastructure/supabase";
import { setup as t } from "@/strings";

// An owner's own details (DM34): country and city are seen by the team, the rest is private.
export type OwnerDetails = { email: string; country: string | null; city: string; occupation: string; dob: string };

export const emptyDetails: OwnerDetails = { email: "", country: null, city: "", occupation: "", dob: "" };

/** Saved details, and whether About you is already done. Throws the Supabase error. */
export async function loadOwnerDetails(userId: string) {
  const [pub, priv] = await Promise.all([
    supabase.from("profile").select("country, city").eq("id", userId).single(),
    supabase.from("profile_private").select("email, occupation, date_of_birth").eq("id", userId).maybeSingle(),
  ]);
  if (pub.error) throw pub.error;
  if (priv.error) throw priv.error;
  const details: OwnerDetails = {
    email: priv.data?.email ?? "",
    country: pub.data.country,
    city: pub.data.city ?? "",
    occupation: priv.data?.occupation ?? "",
    dob: fromIsoDate(priv.data?.date_of_birth),
  };
  return { details, complete: !!(details.country && details.city && details.email) };
}

/** Saves both halves. The caller has already checked the email and date. Throws the Supabase error. */
export async function saveOwnerDetails(userId: string, d: OwnerDetails) {
  const [pub, priv] = await Promise.all([
    supabase.from("profile").update({ country: d.country, city: d.city.trim() }).eq("id", userId),
    supabase.from("profile_private").upsert({
      id: userId,
      email: d.email.trim(),
      occupation: d.occupation.trim() || null,
      date_of_birth: toDob(d.dob) ?? null,
      updated_at: new Date().toISOString(),
    }),
  ]);
  if (pub.error) throw pub.error;
  if (priv.error) throw priv.error;
}

/** What's wrong with the details in plain words, or null when they can be saved. */
export function detailsError(d: OwnerDetails) {
  if (!isEmail(d.email)) return t.emailInvalid;
  if (toDob(d.dob) === undefined) return t.dobInvalid;
  return null;
}
