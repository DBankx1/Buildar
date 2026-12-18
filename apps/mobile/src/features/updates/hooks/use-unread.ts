import { useEffect, useSyncExternalStore } from "react";
import { AppState } from "react-native";
import { countUnread, markReadUpTo, onNewUpdate } from "@/features/updates/repositories/update-repository";

// The unread count behind the Updates tab badge (DM38), shared by the tab bar and the Updates screen.
// `version` moves when a new event lands, so an open Updates screen reloads itself.
let state = { count: 0, version: 0 };
const listeners = new Set<() => void>();
const set = (next: Partial<typeof state>) => { state = { ...state, ...next }; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

let asked = 0; // only the newest count request may write, so a slow old answer can't undo a newer one
async function refresh() {
  const ask = ++asked;
  const count = await countUnread();
  if (count === null || ask !== asked) return; // a failed count keeps the badge as it was; the feed shows its own error
  set({ count });
}

/** Marks Updates read up to the newest line shown, then recounts in case something landed meanwhile. */
export async function markUpdatesRead(newestAt: string) {
  set({ count: 0 });
  if (await markReadUpTo(newestAt)) refresh();
}

/** The unread count and a version that moves on each new event. */
export function useUnread() {
  return useSyncExternalStore(subscribe, () => state);
}

/** Keeps the count live while signed in: on start, when the app comes back, and when an event lands. */
export function useLiveUnread(me: string) {
  useEffect(() => {
    if (!me) { set({ count: 0 }); return; } // signed out: no badge for the next person
    refresh();
    let timer: ReturnType<typeof setTimeout> | undefined;
    // A burst of events (five photos) settles into one recount.
    const landed = () => { clearTimeout(timer); timer = setTimeout(() => { set({ version: state.version + 1 }); refresh(); }, 400); };
    const stopListening = onNewUpdate(me, landed);
    const app = AppState.addEventListener("change", (s) => s === "active" && landed());
    return () => { clearTimeout(timer); app.remove(); stopListening(); };
  }, [me]);
}
