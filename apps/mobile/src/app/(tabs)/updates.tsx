import { router, useIsFocused } from "expo-router";
import { Camera, FileText, Layers, MapPin, TriangleAlert, Users, Wallet } from "lucide-react-native";
import { useCallback, useEffect, useRef } from "react";
import { FeedRow, FeedRowSkeleton } from "@/components/feed-row";
import { TabPage } from "@/components/tab-page";
import { listUpdates } from "@/lib/activity";
import { useAuth } from "@/lib/auth";
import { when } from "@/lib/progress";
import { markUpdatesRead, useUnread } from "@/lib/unread";
import { useOnFocus } from "@/lib/use-on-focus";
import type { UpdateKind } from "@/lib/updates";
import { updates as t } from "@/strings";

const ICON = { stage: Layers, photo: Camera, issue: TriangleAlert, money: Wallet, people: Users, document: FileText, site: MapPin } satisfies Record<UpdateKind, unknown>;

// Updates: everything that happened on every site, newest first. Each line opens its project.
// Opening it reads everything shown; lines that were new stay marked until you leave (DM38).
export default function Updates() {
  const me = useAuth().session?.user.id ?? "";
  const { data, failed, retry } = useOnFocus(useCallback(async () => {
    const lines = await listUpdates(me);
    if (lines[0]) markUpdatesRead(lines[0].at);
    return lines;
  }, [me]));

  // An event that lands while this tab is on screen reloads it; one that lands elsewhere waits for the next visit.
  const { version } = useUnread();
  const focused = useIsFocused();
  const handled = useRef(version);
  useEffect(() => {
    if (!focused || handled.current === version) { handled.current = version; return; }
    handled.current = version;
    return retry();
  }, [focused, version, retry]);
  return (
    <TabPage
      placeholder={<FeedRowSkeleton />}
      title={t.title}
      items={data}
      failed={failed}
      failedText={t.loadFailed}
      emptyText={t.empty}
      onRetry={retry}
      renderItem={(u) => (
        <FeedRow
          Icon={ICON[u.kind]}
          tone={u.tone ?? "none"}
          text={u.text}
          meta={`${u.project}, ${when(u.at)}`}
          unread={u.unread}
          onPress={() => router.push(u.target)}
        />
      )}
    />
  );
}
