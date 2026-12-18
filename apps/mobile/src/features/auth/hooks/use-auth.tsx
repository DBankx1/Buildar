import type { Session } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { loadProfile, onSessionChange, saveProfileName } from "@/features/auth/repositories/auth-repository";
import { Sentry } from "@/infrastructure/sentry";
import { errorMessage } from "@/shared/utils/error-message";
import { auth as t } from "@/strings";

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
    return onSessionChange((s) => {
      setSession(s);
      Sentry.setUser(s ? { id: s.user.id } : null); // the id only: errors group by person without saying who
    });
  }, []);

  const userId = session?.user.id;
  const name = loaded && loaded.userId === userId ? loaded.name : undefined;
  const colour = loaded && loaded.userId === userId ? loaded.colour ?? null : null;
  useEffect(() => {
    if (!userId) return;
    loadProfile(userId).then((profile) => setLoaded({ userId, ...profile }));
  }, [userId]);

  const saveName = useCallback(async (value: string, invited: boolean) => {
    if (!userId) return t.failed;
    const error = await saveProfileName(userId, value);
    if (error) return errorMessage(error);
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
