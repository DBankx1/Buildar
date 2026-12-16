import { router, Tabs, useFocusEffect } from "expo-router";
import { Activity, CheckCheck, House, UserRound, Users } from "lucide-react-native";
import { useCallback, useState } from "react";
import { FloatingBar, type BarItem } from "@/components/floating-bar";
import { useAuth } from "@/lib/auth";
import { loadReviewQueue } from "@/lib/dashboard";
import { dash as t } from "@/strings";

const ITEMS: BarItem[] = [
  { key: "home", label: t.home, Icon: House },
  { key: "updates", label: t.updates, Icon: Activity },
  { key: "team", label: t.teamTab, Icon: Users },
  { key: "you", label: t.you, Icon: UserRound },
];

// Home, Updates, Team and You share one floating bar (DESIGN UI11). It is the tab bar, so it stays
// mounted between tabs and switching never replays its entrance (UI19 rule 7).
export default function TabsLayout() {
  const { session } = useAuth();
  const me = session?.user.id ?? "";
  const [queue, setQueue] = useState<{ count: number; projectId: string | null }>({ count: 0, projectId: null });

  // Refreshed whenever the tabs come back into view, e.g. after a review.
  useFocusEffect(useCallback(() => {
    let live = true;
    // A failed count only hides the badge; the projects themselves show their own error.
    loadReviewQueue(me).then((q) => live && setQueue(q), () => {});
    return () => { live = false; };
  }, [me]));

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ state, navigateToTab }) => (
        <FloatingBar
          items={ITEMS}
          active={state.routes[state.index].name}
          onSelect={(name) => {
            const route = state.routes.find((r) => r.name === name);
            if (route) navigateToTab(route.key);
          }}
          center={{
            label: t.reviewLabel(queue.count), Icon: CheckCheck, count: queue.count, disabled: !queue.projectId,
            onPress: () => queue.projectId && router.push({ pathname: "/project/[id]/review", params: { id: queue.projectId } }),
          }}
        />
      )}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="updates" />
      <Tabs.Screen name="team" />
      <Tabs.Screen name="you" />
    </Tabs>
  );
}
