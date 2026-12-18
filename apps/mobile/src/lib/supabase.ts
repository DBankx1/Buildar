import "expo-sqlite/localStorage/install";
import { createClient } from "@supabase/supabase-js";
import { AppState } from "react-native";
import type { Database } from "./database.types";
import { Sentry } from "./sentry";

// Every database call passes here, so failures reach Sentry even where a screen handles them with a friendly message.
// Only the method, path and status are sent: query strings can hold phone numbers and ids.
async function watched(input: RequestInfo | URL, init?: RequestInit) {
  const method = init?.method ?? "GET";
  const path = new URL(input instanceof Request ? input.url : String(input)).pathname;
  try {
    const res = await fetch(input, init);
    if (res.status >= 500) Sentry.logger.error("Supabase request failed", { method, path, status: res.status });
    else if (res.status >= 400) Sentry.logger.warn("Supabase request refused", { method, path, status: res.status });
    return res;
  } catch (error) {
    Sentry.logger.warn("Supabase request could not be sent", { method, path }); // usually no signal on site
    throw error;
  }
}

export const supabase = createClient<Database>(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  { auth: { storage: localStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false }, global: { fetch: watched } },
);

// Timers pause in the background, so refresh only while the app is in front.
AppState.addEventListener("change", (state) =>
  state === "active" ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh(),
);
