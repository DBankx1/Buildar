import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { FileText, Layers, LayoutGrid, TriangleAlert, Wallet } from "lucide-react-native";
import { useCallback, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedReaction, useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { DashError } from "@/components/dash-states";
import { ProjectSkeleton } from "@/components/screen-skeletons";
import { FloatingBar, type BarItem } from "@/components/floating-bar";
import { IssueRow } from "@/components/issue-row";
import { MoneyCard } from "@/components/money-card";
import { PhotoStrip } from "@/components/photo-strip";
import { HERO_HEIGHT, HeroTitle, ProjectHero } from "@/components/project-hero";
import { ProjectTopBar } from "@/components/project-top-bar";
import { ProgressCard } from "@/components/progress-card";
import { ReviewCard } from "@/components/review-card";
import { TeamRow } from "@/components/team-row";
import { Toast } from "@/components/toast";
import { useAuth } from "@/lib/auth";
import { loadProject, loadReview, type Photo, type ProjectSummary, type Review } from "@/lib/dashboard";
import { onSite, progress, when } from "@/lib/progress";
import { dash as t } from "@/strings";
import { color, screen, shadowUp } from "@/theme";

const SOLID_AT = HERO_HEIGHT - 150; // scroll offset where the frosted top bar has fully faded in
type Tab = "overview" | "stages" | "issues" | "money" | "documents";

// A project: the newest site photo, a sheet with the overview over it, and the project tabs below (DESIGN UI11, UI12).
export default function Project() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<{ project: ProjectSummary; recent: Photo[]; review: Review | null }>();
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<Tab>("overview");
  const [toast, setToast] = useState<string>();
  const [solid, setSolid] = useState(false);
  const approvedBefore = useRef<number>(undefined);
  const scrollY = useSharedValue(0);

  const load = useCallback(() => {
    let live = true;
    setFailed(false);
    Promise.all([loadProject(id, session?.user.id ?? ""), loadReview(id)]).then(([p, review]) => {
      if (!live) return;
      const at = progress(p.project.stages);
      // Coming back from the review sheet with one more stage approved: say so (UI19 rule 1).
      if (approvedBefore.current !== undefined && at.approved > approvedBefore.current) {
        const done = at.stages.filter((s) => s.status === "approved").at(-1);
        setToast(t.approvedToast(done?.name ?? ""));
        setTimeout(() => live && setToast(undefined), 3000);
      }
      approvedBefore.current = at.approved;
      setData({ ...p, review });
    }, () => live && setFailed(true));
    return () => { live = false; };
  }, [id, session?.user.id]);
  useFocusEffect(load);

  const onScroll = useAnimatedScrollHandler((e) => { scrollY.set(e.contentOffset.y); });
  // The status bar turns dark once the frosted bar covers the photo; React hears only the crossing.
  useAnimatedReaction(() => scrollY.get() > SOLID_AT - 20, (now, before) => { if (now !== before) scheduleOnRN(setSolid, now); });

  if (!data) return failed ? <DashError message={t.loadFailed} retry={t.tryAgain} onRetry={load} /> : <ProjectSkeleton />;

  const { project: p, recent, review } = data;
  const at = progress(p.stages);
  const owner = p.role === "owner";
  const budget = p.stages.reduce((n, s) => n + s.budgetKobo, 0);
  const spent = p.stages.reduce((n, s) => n + s.spentKobo, 0);
  const seesMoney = owner || budget > 0;
  const current = at.current;
  const newest = recent[0];
  const openReview = () => router.push({ pathname: "/project/[id]/review", params: { id } });

  const tabs: BarItem[] = [
    { key: "overview", label: t.overview, Icon: LayoutGrid },
    { key: "stages", label: t.stages, Icon: Layers, badge: owner ? p.reviews : 0 },
    { key: "issues", label: t.issues, Icon: TriangleAlert, badge: p.openIssues.length, badgeTone: "problem" },
    ...(seesMoney ? [{ key: "money", label: t.money, Icon: Wallet }] : []),
    { key: "documents", label: t.documents, Icon: FileText },
  ];
  const tabLabel = tabs.find((x) => x.key === tab)?.label ?? "";

  return (
    <View style={screen}>
      <StatusBar style={solid ? "dark" : "light"} />
      <ProjectHero photoUrl={p.photo?.url ?? null} photoLabel={newest ? t.heroPhoto(when(newest.takenAt)) : t.noPhotos} scrollY={scrollY} />
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        overScrollMode="always"
        contentContainerStyle={{ paddingTop: insets.top + HERO_HEIGHT - 240, paddingBottom: insets.bottom + 120 }}
      >
        <HeroTitle
          name={p.name}
          address={p.address}
          stamp={newest && onSite(newest.distanceM) ? t.onSiteAt(when(newest.takenAt)) : null}
        />
        <View style={styles.sheet}>
          {tab !== "overview" ? (
            // shortcut: only Overview is built; the other tabs say so until their screens exist.
            <Text style={styles.soon}>{t.tabSoon(tabLabel)}</Text>
          ) : (
            <View style={styles.stack}>
              {current && (
                <ProgressCard
                  stage={at.approved === at.total ? t.allDone : current.name}
                  line={t.stageLine(at.index + 1, at.total, current.status, owner)}
                  waiting={owner && current.status === "submitted"}
                  statuses={at.stages.map((s) => s.status)}
                  courseLabel={t.stagesApproved(at.approved, at.total)}
                  first={at.stages[0].name}
                  next={at.next?.name ?? null}
                  last={at.stages[at.total - 1].name}
                  approvedCount={at.approved}
                />
              )}
              {owner && review && (
                <ReviewCard
                  title={t.sentForReview(review.by, review.stageName)}
                  meta={t.reviewMeta(review.photos.length, when(review.sentAt), review.photos.every((x) => onSite(x.distanceM)))}
                  by={review.by}
                  thumbs={review.photos.map((x, i) => ({ url: x.url, label: t.photoOf(i + 1, review.photos.length) }))}
                  onOpen={openReview}
                />
              )}
              {seesMoney && budget > 0 && (
                <MoneyCard
                  spentKobo={spent}
                  budgetKobo={budget}
                  alert={p.alerts > 0}
                  stage={current && current.budgetKobo ? { name: current.name, spentKobo: current.spentKobo, budgetKobo: current.budgetKobo } : null}
                  pendingKobo={p.pendingPaymentKobo}
                />
              )}
            </View>
          )}
          {tab === "overview" && recent.length > 0 && (
            <>
              <Text style={styles.h3} accessibilityRole="header">{t.fromSite}</Text>
              <PhotoStrip photos={recent} />
            </>
          )}
          {tab === "overview" && p.openIssues.length > 0 && (
            <>
              <Text style={styles.h3} accessibilityRole="header">{t.openIssues(p.openIssues.length)}</Text>
              <View style={styles.stack}>
                {p.openIssues.slice(0, 3).map((i) => <IssueRow key={i.id} title={i.title} detail={t.raised(i.raisedBy, when(i.raisedAt))} />)}
              </View>
            </>
          )}
          {tab === "overview" && p.team.length > 0 && (
            <>
              <Text style={styles.h3} accessibilityRole="header">{t.teamTitle}</Text>
              <TeamRow people={p.team.map((m) => ({ name: m.name, role: t.role[m.role] ?? m.role }))} />
            </>
          )}
        </View>
      </Animated.ScrollView>
      <ProjectTopBar name={p.name} scrollY={scrollY} solidAt={SOLID_AT} onBack={() => router.back()} />
      {toast && <Toast key={toast} text={toast} bottom={insets.bottom + 100} />}
      <FloatingBar items={tabs} active={tab} onSelect={(k) => setTab(k as Tab)} />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { marginTop: 22, borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingTop: 16, minHeight: 600,
    backgroundColor: color.ground, boxShadow: shadowUp },
  stack: { paddingHorizontal: 20, gap: 14 },
  h3: { fontSize: 17, fontWeight: "700", color: color.ink, paddingHorizontal: 22, paddingTop: 24, paddingBottom: 10 },
  soon: { fontSize: 15, color: color.cement, paddingHorizontal: 24, paddingTop: 24, lineHeight: 22 },
});
