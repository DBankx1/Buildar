import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/infrastructure/supabase";

/** Calls back with each sign-in change, starting with the saved one (INITIAL_SESSION). Returns the unsubscribe. */
export function onSessionChange(callback: (session: Session | null) => void) {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session));
  return () => data.subscription.unsubscribe();
}

/** The person's name (null until they give one) and saved avatar colour. */
export async function loadProfile(userId: string) {
  const { data } = await supabase.from("profile").select("name, avatar_colour").eq("id", userId).single();
  return { name: data?.name?.trim() || null, colour: data?.avatar_colour ?? null };
}

/** Saves the person's name. Returns the Supabase error, or null. */
export async function saveProfileName(userId: string, name: string) {
  const { error } = await supabase.from("profile").update({ name }).eq("id", userId);
  return error;
}

// Phone sign-in. Each throws the Supabase error; show it with errorMessage.
export async function sendCode(phone: string) {
  const { error } = await supabase.auth.signInWithOtp({ phone });
  if (error) throw error;
}
export async function verifyCode(phone: string, code: string) {
  const { error } = await supabase.auth.verifyOtp({ phone, token: code, type: "sms" });
  if (error) throw error;
}
export const signOut = () => supabase.auth.signOut();
