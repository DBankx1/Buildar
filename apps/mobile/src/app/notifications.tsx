import { router } from "expo-router";
import { Eye, FileText, Handshake, PencilRuler, TriangleAlert, Wallet, type LucideIcon } from "lucide-react-native";
import { useCallback } from "react";
import { StyleSheet, Text } from "react-native";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { listProjects } from "@/features/projects/repositories/project-repository";
import type { ProjectSummary } from "@/features/projects/types/project.types";
import { FeedRow, FeedRowSkeleton } from "@/features/updates/components/feed-row";
import { DashError } from "@/shared/components/dash-states";
import { Skeleton } from "@/shared/components/skeleton";
import { SubPage } from "@/shared/components/sub-page";
import { useOnFocus } from "@/shared/hooks/use-on-focus";
import { budget, dash, docs, notices as t, projectSetup } from "@/strings";
import { color } from "@/theme";

type Notice = { key: string; Icon: LucideIcon; tone: "waiting" | "problem"; text: string; project: string; open: () => void };

// What needs this person across every project: for the owner stages to review, budget alerts, disputed payments and
// requests for papers (D18, D41); for the owner and the contractor, their turns in the budget agreement (D42);
// for the contractor, the drawings to check (D40).
function noticesFor(p: ProjectSummary): Notice[] {
  const budgetNotice: Notice[] = p.budgetTurns ? [{ key: `${p.id}-b`, Icon: Handshake, tone: "waiting", text: budget.notice(p.budgetTurns), project: p.name,
    open: () => router.push({ pathname: "/project/[id]/budget", params: { id: p.id } }) }] : [];
  if (p.role !== "owner") return [
    ...(p.drawingsTurn ? [{ key: `${p.id}-w`, Icon: PencilRuler, tone: "waiting" as const, text: projectSetup.drawingsTitle, project: p.name,
      open: () => router.push({ pathname: "/project/[id]/drawings", params: { id: p.id } }) }] : []),
    ...budgetNotice,
  ];
  const project = { pathname: "/project/[id]", params: { id: p.id } } as const;
  const review = p.stages.find((s) => s.status === "submitted");
  return [
    ...(review ? [{ key: `${p.id}-r`, Icon: Eye, tone: "waiting" as const, text: t.review(review.name), project: p.name,
      open: () => router.push({ pathname: "/project/[id]/review", params: { id: p.id } }) }] : []),
    ...(p.alerts ? [{ key: `${p.id}-a`, Icon: Wallet, tone: "waiting" as const, text: t.alerts(p.alerts), project: p.name, open: () => router.push(project) }] : []),
    ...(p.docAsks ? [{ key: `${p.id}-q`, Icon: FileText, tone: "waiting" as const, text: docs.noticeAsks(p.docAsks), project: p.name,
      open: () => router.push({ pathname: "/project/[id]", params: { id: p.id, tab: "documents" } }) }] : []),
    ...(p.disputes ? [{ key: `${p.id}-d`, Icon: TriangleAlert, tone: "problem" as const, text: t.disputes(p.disputes), project: p.name, open: () => router.push(project) }] : []),
    ...budgetNotice,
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
      {!notices && <Skeleton style={styles.rows}>{[0, 1, 2].map((i) => <FeedRowSkeleton key={i} />)}</Skeleton>}
      {notices?.length === 0 && <Text style={styles.empty}>{t.empty}</Text>}
      {notices?.map((n) => <FeedRow key={n.key} Icon={n.Icon} tone={n.tone} text={n.text} meta={n.project} onPress={n.open} />)}
    </SubPage>
  );
}

const styles = StyleSheet.create({
  rows: { gap: 14 },
  empty: { fontSize: 15, lineHeight: 22, color: color.cement },
});
