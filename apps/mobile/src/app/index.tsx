import { router } from "expo-router";
import { useEffect } from "react";
import { useAuth } from "@/features/auth/hooks/use-auth";

// Entry route, never protected: the router lands here whenever a guard closes,
// and this sends each person to the step they're on.
// A plain effect, not <Redirect> or a focus effect: after sign-out on web this screen mounts
// without ever being focused, so anything waiting for focus never runs.
export default function Index() {
  const { session, name, welcomePending } = useAuth();
  const target = !session ? "/sign-in" : !name ? "/your-name" : welcomePending ? "/welcome" : "/home";
  useEffect(() => { router.replace(target); }, [target]);
  return null;
}
