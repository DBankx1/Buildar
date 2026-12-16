import "expo-sqlite/localStorage/install";
import { createClient } from "@supabase/supabase-js";
import { AppState } from "react-native";
import type { Database } from "./database.types";

export const supabase = createClient<Database>(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  { auth: { storage: localStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false } },
);

// Timers pause in the background, so refresh only while the app is in front.
AppState.addEventListener("change", (state) =>
  state === "active" ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh(),
);
