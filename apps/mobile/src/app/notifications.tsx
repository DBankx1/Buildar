import { router } from "expo-router";
import { Eye, TriangleAlert, Wallet, type LucideIcon } from "lucide-react-native";
import { useCallback } from "react";
import { ActivityIndicator, StyleSheet, Text } from "react-native";
import { DashError } from "@/components/dash-states";
import { FeedRow } from "@/components/feed-row";
import { SubPage } from "@/components/sub-page";
import { useAuth } from "@/lib/auth";
import { listProjects, type ProjectSummary } from "@/lib/dashboard";
import { useOnFocus } from "@/lib/use-on-focus";
import { dash, notices as t } from "@/strings";
import { color } from "@/theme";

type Notice = { key: string; Icon: LucideIcon; tone: "waiting" | "problem"; text: string; project: string; open: () => void };

// What needs the owner across every project: stages to review, budget alerts, disputed payments (D18).
function noticesFor(p: ProjectSummary): Notice[] {
  if (p.role !== "owner") return [];
  const project = { pathname: "/project/[id]", params: { id: p.id } } as const;
  const review = p.stages.find((s) => s.status === "submitted");
  return [
    ...(review ? [{ key: `${p.id}-r`, Icon: Eye, tone: "waiting" as const, text: t.review(review.name), project: p.name,
      open: () => router.push({ pathname: "/project/[id]/review", params: { id: p.id } }) }] : []),
    ...(p.alerts ? [{ key: `${p.id}-a`, Icon: Wallet, tone: "waiting" as const, text: t.alerts(p.alerts), project: p.name, open: () => router.push(project) }] : []),
    ...(p.disputes ? [{ key: `${p.id}-d`, Icon: TriangleAlert, tone: "problem" as const, text: t.disputes(p.disputes), project: p.name, open: () => router.push(project) }] : []),
  ];
}

export default function Notifications() {
  const { session } = useAuth();
  const me = session?.user.id ?? "";
  const { data, failed, retry } = useOnFocus(useCallback(() => listProjects(me), [me]));
  const notices = data?.flatMap(noticesFor);
  if (failed) return <DashError message={dash.loadFailed} retry={dash.tryAgain} onRetry={retry} />;

  return (
    <SubPage title={t.title}>
      {!notices && <ActivityIndicator color={color.purple} />}
      {notices?.length === 0 && <Text style={styles.empty}>{t.empty}</Text>}
      {notices?.map((n) => <FeedRow key={n.key} Icon={n.Icon} tone={n.tone} text={n.text} meta={n.project} onPress={n.open} />)}
    </SubPage>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 15, lineHeight: 22, color: color.cement },
});
