import { router, Tabs, useFocusEffect } from "expo-router";
import { Activity, CheckCheck, House, UserRound, Users } from "lucide-react-native";
import { useCallback, useState } from "react";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { loadReviewQueue } from "@/features/reviews/repositories/review-repository";
import { useLiveUnread, useUnread } from "@/features/updates/hooks/use-unread";
import { FloatingBar, type BarItem } from "@/shared/components/floating-bar";
import { dash as t } from "@/strings";

const items = (unread: number): BarItem[] => [
  { key: "home", label: t.home, Icon: House },
  { key: "updates", label: t.updates, Icon: Activity, badge: unread },
  { key: "team", label: t.teamTab, Icon: Users },
  { key: "you", label: t.you, Icon: UserRound },
];

// Home, Updates, Team and You share one floating bar (DESIGN UI11). It is the tab bar, so it stays
// mounted between tabs and switching never replays its entrance (UI19 rule 7).
export default function TabsLayout() {
  const { session } = useAuth();
  const me = session?.user.id ?? "";
  useLiveUnread(me);
  const { count: unread } = useUnread();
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
          items={items(unread)}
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
