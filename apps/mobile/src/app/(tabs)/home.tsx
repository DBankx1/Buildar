import { Redirect, router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Plus } from "lucide-react-native";
import { useCallback, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { NeedsBanner } from "@/features/projects/components/needs-banner";
import { ProjectCard } from "@/features/projects/components/project-card";
import { HomeSkeleton } from "@/features/projects/components/screen-skeletons";
import { listProjects } from "@/features/projects/repositories/project-repository";
import type { ProjectSummary } from "@/features/projects/types/project.types";
import { progress } from "@/features/projects/utils/progress";
import { needsYou } from "@/features/projects/utils/project-summary";
import { setupCard } from "@/features/setup/utils/setup-view";
import { BellButton } from "@/features/updates/components/bell-button";
import { Avatar } from "@/shared/components/avatar";
import { DashError } from "@/shared/components/dash-states";
import { Press } from "@/shared/components/motion";
import { when } from "@/shared/utils/format";
import { naira } from "@/shared/utils/naira";
import { dash as t, notices, projectSetup } from "@/strings";
import { color, screen } from "@/theme";

const greeting = (h = new Date().getHours()) => (h < 12 ? t.morning : h < 17 ? t.afternoon : t.evening);

// Home: the "needs you" banner, then every project: those needing you first, newest first within each (DESIGN UI11).
export default function Home() {
  const { session, name, colour } = useAuth();
  const me = session?.user.id ?? "";
  const insets = useSafeAreaInsets();
  const [projects, setProjects] = useState<ProjectSummary[]>();
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    let live = true; // ignore an answer that lands after leaving the screen
    setFailed(false);
    listProjects(me).then((p) => live && setProjects(p), () => live && setFailed(true));
    return () => { live = false; };
  }, [me]);
  useFocusEffect(load); // refresh on coming back, e.g. after approving a stage

  if (!projects) return failed ? <DashError message={t.loadFailed} retry={t.tryAgain} onRetry={load} /> : <HomeSkeleton />;
  if (!projects.length) return <Redirect href="/new-project" />; // no project yet: set one up

  const open = (id: string) => router.push({ pathname: "/project/[id]", params: { id } });
  const total = projects.reduce((n, p) => n + needsYou(p), 0);
  const first = projects.find((p) => needsYou(p) > 0);

  return (
    <View style={screen}>
      <StatusBar style="dark" />
      <FlatList
        data={projects}
        keyExtractor={(p) => p.id}
        contentContainerStyle={[styles.list, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 120 }]}
        ItemSeparatorComponent={Gap}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.hello}>
              <Avatar name={name ?? ""} colour={colour} />
              <View style={styles.grow}>
                <Text style={styles.muted}>{greeting()}</Text>
                <Text style={styles.name} accessibilityRole="header" numberOfLines={1}>{name}</Text>
              </View>
              <BellButton count={total} label={notices.bell(total)} onPress={() => router.push("/notifications")} />
            </View>
            {first && <NeedsBanner count={total} detail={`${first.name}: ${t.needsParts(first.role === "owner" ? first.reviews : 0, first.role === "owner" ? first.alerts : 0,
              first.role === "owner" ? first.disputes : 0, first.role === "owner" ? first.docAsks : 0, first.budgetTurns, first.drawingsTurn ? 1 : 0)}`}
              onPress={() => (total === first.budgetTurns ? router.push({ pathname: "/project/[id]/budget", params: { id: first.id } })
                : total === first.docAsks ? router.push({ pathname: "/project/[id]", params: { id: first.id, tab: "documents" } })
                : total === 1 && first.drawingsTurn ? router.push({ pathname: "/project/[id]/drawings", params: { id: first.id } })
                : open(first.id))} />}
            <View style={styles.heading}>
              <Text style={styles.h2} accessibilityRole="header">{t.yourProjects}</Text>
              <Text style={styles.muted}>{t.projectCount(projects.length)}</Text>
            </View>
          </View>
        }
        renderItem={({ item: p }) => {
          const at = progress(p.stages);
          const stage = at.current?.name ?? "";
          const state = at.approved === at.total ? t.allDone : t.stageLine(at.index + 1, at.total, at.current?.status ?? "not_started", p.role === "owner");
          const budget = p.stages.reduce((n, s) => n + s.budgetKobo, 0);
          const spent = p.stages.reduce((n, s) => n + s.spentKobo, 0);
          const setup = setupCard(p);
          return (
            <ProjectCard
              name={p.name}
              address={p.address}
              photoUrl={p.photo?.url ?? null}
              photoWhen={p.photo ? when(p.photo.takenAt) : null}
              stage={stage}
              stageLine={state}
              percent={at.percent}
              statuses={at.stages.map((s) => s.status)}
              courseLabel={t.stagesApproved(at.approved, at.total)}
              money={budget ? t.spentOf(naira(spent), naira(budget)) : null}
              needs={needsYou(p)}
              team={p.team}
              label={setup ? projectSetup.cardLabel(p.name, setup.chip, setup.title, setup.line) : t.cardLabel(p.name, stage, state, needsYou(p))}
              setup={setup}
              onPress={() => open(p.id)}
            />
          );
        }}
        ListFooterComponent={
          <View style={styles.footer}>
            <Press onPress={() => router.push("/new-project")} accessibilityRole="button" style={styles.newProject}>
              <Plus size={22} color={color.purple} aria-hidden />
              <Text style={styles.newText}>{t.newProject}</Text>
            </Press>
          </View>
        }
      />
    </View>
  );
}

const Gap = () => <View style={styles.gap} />;

const styles = StyleSheet.create({
  list: { paddingHorizontal: 20 },
  header: { gap: 22, marginBottom: 12 },
  hello: { flexDirection: "row", alignItems: "center", gap: 12 },
  grow: { flex: 1 },
  name: { fontSize: 22, fontWeight: "700", color: color.ink, letterSpacing: -0.3 },
  muted: { fontSize: 13, color: color.cement },
  heading: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginTop: 4 },
  h2: { fontSize: 18, fontWeight: "700", color: color.ink },
  gap: { height: 14 },
  footer: { marginTop: 14 },
  newProject: { minHeight: 56, borderRadius: 20, borderWidth: 1.5, borderStyle: "dashed", borderColor: color.blockLine,
    flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center" },
  newText: { fontSize: 15, fontWeight: "700", color: color.purple },
});
