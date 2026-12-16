import { Redirect } from "expo-router";
import { useAuth } from "@/lib/auth";

// Entry route, never protected: the router lands here whenever a guard closes,
// and this sends each person to the step they're on.
export default function Index() {
  const { session, name, welcomePending } = useAuth();
  if (!session) return <Redirect href="/sign-in" />;
  if (!name) return <Redirect href="/your-name" />;
  return <Redirect href={welcomePending ? "/welcome" : "/home"} />;
}
