import type { AuthError, Session } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { auth as t } from "@/strings";
import { supabase } from "@/lib/supabase";

type Auth = {
  session: Session | null | undefined; // undefined while loading
  name: string | null | undefined;     // profile name; null = new person who hasn't named themselves
  welcomePending: boolean;             // true from saving a name until the welcome screen is done
  saveName: (name: string) => Promise<string | null>;
  finishWelcome: () => void;
};

const AuthContext = createContext<Auth | null>(null);
export const useAuth = () => useContext(AuthContext)!;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  // Keyed by user, so a different sign-in never sees the last person's name while loading.
  const [loaded, setLoaded] = useState<{ userId: string; name: string | null }>();
  const [welcomePending, setWelcomePending] = useState(false);

  useEffect(() => {
    // Fires INITIAL_SESSION first, so this also loads a saved sign-in.
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  const name = loaded && loaded.userId === userId ? loaded.name : undefined;
  useEffect(() => {
    if (!userId) return;
    supabase.from("profile").select("name").eq("id", userId).single()
      .then(({ data }) => setLoaded({ userId, name: data?.name?.trim() || null }));
  }, [userId]);

  async function saveName(value: string) {
    const { error } = await supabase.from("profile").update({ name: value }).eq("id", userId!);
    if (error) return authMessage(error);
    setWelcomePending(true);
    setLoaded({ userId: userId!, name: value });
    return null;
  }

  return (
    <AuthContext.Provider value={{ session, name, welcomePending, saveName, finishWelcome: () => setWelcomePending(false) }}>
      {children}
    </AuthContext.Provider>
  );
}

// Supabase errors in the app's own words (DESIGN UI16).
export function authMessage(error: AuthError | { message: string; status?: number; name?: string }, wrongCode?: string) {
  if ("status" in error && error.status === 429) return t.tooMany;
  if (error.name === "AuthRetryableFetchError" || /network|fetch/i.test(error.message)) return t.offline;
  return wrongCode ?? t.failed;
}
