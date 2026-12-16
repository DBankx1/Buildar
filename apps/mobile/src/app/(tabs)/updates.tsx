import { router } from "expo-router";
import { Camera, Layers, TriangleAlert, Users, Wallet } from "lucide-react-native";
import { FeedRow, FeedRowSkeleton } from "@/components/feed-row";
import { TabPage } from "@/components/tab-page";
import { listUpdates } from "@/lib/activity";
import { when } from "@/lib/progress";
import { useOnFocus } from "@/lib/use-on-focus";
import type { UpdateKind } from "@/lib/updates";
import { updates as t } from "@/strings";

const ICON = { stage: Layers, photo: Camera, issue: TriangleAlert, money: Wallet, people: Users } satisfies Record<UpdateKind, unknown>;

// Updates: everything that happened on every site, newest first. Each line opens its project.
export default function Updates() {
  const { data, failed, retry } = useOnFocus(listUpdates);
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
          onPress={() => router.push({ pathname: "/project/[id]", params: { id: u.projectId } })}
        />
      )}
    />
  );
}
