import type { Session } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { auth as t } from "@/strings";
import { Sentry } from "@/lib/sentry";
import { supabase } from "@/lib/supabase";

type Auth = {
  session: Session | null | undefined; // undefined while loading
  name: string | null | undefined;     // profile name; null = new person who hasn't named themselves
  colour: string | null;               // their saved avatar colour (DESIGN UI26); null until loaded
  welcomePending: boolean;             // true from an invited person saving their name until the welcome screen is done
  saveName: (name: string, invited: boolean) => Promise<string | null>;
  finishWelcome: () => void;
};

const AuthContext = createContext<Auth | null>(null);
export const useAuth = () => useContext(AuthContext)!;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  // Keyed by user, so a different sign-in never sees the last person's name while loading.
  const [loaded, setLoaded] = useState<{ userId: string; name: string | null; colour?: string | null }>();
  const [welcomePending, setWelcomePending] = useState(false);

  useEffect(() => {
    // Fires INITIAL_SESSION first, so this also loads a saved sign-in.
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      Sentry.setUser(s ? { id: s.user.id } : null); // the id only: errors group by person without saying who
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  const name = loaded && loaded.userId === userId ? loaded.name : undefined;
  const colour = loaded && loaded.userId === userId ? loaded.colour ?? null : null;
  useEffect(() => {
    if (!userId) return;
    supabase.from("profile").select("name, avatar_colour").eq("id", userId).single()
      .then(({ data }) => setLoaded({ userId, name: data?.name?.trim() || null, colour: data?.avatar_colour ?? null }));
  }, [userId]);

  const saveName = useCallback(async (value: string, invited: boolean) => {
    if (!userId) return t.failed;
    const { error } = await supabase.from("profile").update({ name: value }).eq("id", userId);
    if (error) return authMessage(error);
    setWelcomePending(invited);
    setLoaded((l) => ({ userId, name: value, colour: l?.userId === userId ? l.colour : null }));
    return null;
  }, [userId]);
  const finishWelcome = useCallback(() => setWelcomePending(false), []);

  // Stable value, so screens re-render only when what they read changes.
  const value = useMemo(
    () => ({ session, name, colour, welcomePending, saveName, finishWelcome }),
    [session, name, colour, welcomePending, saveName, finishWelcome],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Phone sign-in. Each throws the Supabase error; show it with authMessage.
export async function sendCode(phone: string) {
  const { error } = await supabase.auth.signInWithOtp({ phone });
  if (error) throw error;
}
export async function verifyCode(phone: string, code: string) {
  const { error } = await supabase.auth.verifyOtp({ phone, token: code, type: "sms" });
  if (error) throw error;
}
export const signOut = () => supabase.auth.signOut();

// Supabase errors in the app's own words (DESIGN UI16).
export function authMessage(error: unknown, wrongCode?: string) {
  const e = (error ?? {}) as { message?: string; status?: number; name?: string };
  if (e.status === 429) return t.tooMany;
  if (e.name === "AuthRetryableFetchError" || /network|fetch/i.test(e.message ?? "")) return t.offline;
  return wrongCode ?? t.failed;
}
