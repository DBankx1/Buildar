import type { ProjectTab } from "@/lib/updates";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { FileText, Layers, LayoutGrid, TriangleAlert, Wallet } from "lucide-react-native";
import { useCallback, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedReaction, useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { DashError } from "@/components/dash-states";
import { BudgetCard } from "@/components/budget-card";
import { DocumentsTab } from "@/components/documents-tab";
import { useArrive } from "@/components/motion";
import { ProjectSkeleton } from "@/components/screen-skeletons";
import { FloatingBar, type BarItem } from "@/components/floating-bar";
import { IssueRow } from "@/components/issue-row";
import { MoneyCard } from "@/components/money-card";
import { PhotoStrip } from "@/components/photo-strip";
import { HERO_HEIGHT, HeroTitle, ProjectHero } from "@/components/project-hero";
import { ProjectTopBar } from "@/components/project-top-bar";
import { ProgressCard } from "@/components/progress-card";
import { ReviewCard } from "@/components/review-card";
import { SetupCard } from "@/components/setup-card";
import { SetupNote } from "@/components/setup-note";
import { TeamRow } from "@/components/team-row";
import { Toast } from "@/components/toast";
import { useAuth } from "@/lib/auth";
import { loadProject, loadReview, type Photo, type ProjectSummary, type Review } from "@/lib/dashboard";
import { onSite, progress, when } from "@/lib/progress";
import { SECTIONS, STEPS, type StepKey } from "@/lib/setup";
import { isBuilding, setupFor } from "@/lib/setup-view";
import { budget as budgetStrings, dash as t, projectSetup as st } from "@/strings";
import { color, screen, shadowUp } from "@/theme";
import { backOr } from "@/lib/navigation";

const SOLID_AT = HERO_HEIGHT - 150; // scroll offset where the frosted top bar has fully faded in
type Tab = ProjectTab;
// shortcut: Overview shows the stage, issues and money summaries until those tabs are built; open them directly then.
const BUILT: Tab[] = ["overview", "money", "documents"];

// A project: the newest site photo, a sheet with the overview over it, and the project tabs below (DESIGN UI11, UI12).
export default function Project() {
  const { id, tab: startTab } = useLocalSearchParams<{ id: string; tab?: Tab }>();
  const { session } = useAuth();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<{ project: ProjectSummary; recent: Photo[]; review: Review | null }>();
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<Tab>(startTab && BUILT.includes(startTab) ? startTab : "overview");
  const [toast, setToast] = useState<string>();
  const [solid, setSolid] = useState(false);
  const [arrived, setArrived] = useState(false); // the build just took over from setup, while this screen was open
  const arrive = useArrive(arrived);
  const buildingBefore = useRef<boolean>(undefined);
  const approvedBefore = useRef<number>(undefined);
  const setUpBefore = useRef<boolean>(undefined);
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
      // Coming back with setup just finished (the contractor approved the drawings): say so once.
      const setUp = p.project.setup.drawingsApproved;
      if (setUpBefore.current === false && setUp) {
        setToast(st.setUpToast);
        setTimeout(() => live && setToast(undefined), 3000);
      }
      setUpBefore.current = setUp;
      // The build taking over from setup while you watch (rare): the overview cards rise into place once.
      const building = isBuilding(p.project);
      if (buildingBefore.current === false && building) {
        setArrived(true);
        setTimeout(() => setArrived(false), 1000); // so switching tabs later doesn't replay it
      }
      buildingBefore.current = building;
      setData({ ...p, review });
    }, () => live && setFailed(true));
    return () => { live = false; };
  }, [id, session?.user.id]);
  useFocusEffect(load);

  const say = useCallback((text: string) => {
    setToast(text);
    setTimeout(() => setToast((now) => (now === text ? undefined : now)), 3000);
  }, []);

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
  const setup = setupFor(p);
  const building = isBuilding(p);
  // The budget is being agreed: the owner proposed it and the contractor is on the project (PRODUCT D42).
  const budgetNote = p.setup.budgetApproved && !p.setup.budgetAgreed && setup.contractor && (owner || p.role === "contractor")
    ? { other: owner ? setup.contractorLabel : setup.owner } : null;
  const openStep = (k: StepKey) => k === "budget"
    ? router.push({ pathname: "/project/[id]/budget", params: { id } })
    : router.push({ pathname: "/project/[id]/papers/[section]", params: { id, section: k } });
  const added = Object.fromEntries(STEPS.map((k) => [k, k === "budget" ? 0
    : SECTIONS[k].slots.filter((x) => p.setup.types.has(x.type)).length])) as Record<StepKey, number>;

  const tabs: BarItem[] = [
    { key: "overview", label: t.overview, Icon: LayoutGrid },
    { key: "stages", label: t.stages, Icon: Layers, badge: owner ? p.reviews : 0 },
    { key: "issues", label: t.issues, Icon: TriangleAlert, badge: p.openIssues.length, badgeTone: "problem" },
    ...(seesMoney ? [{ key: "money", label: t.money, Icon: Wallet }] : []),
    { key: "documents", label: t.documents, Icon: FileText, badge: owner ? p.docAsks : 0 },
  ];
  const tabLabel = tabs.find((x) => x.key === tab)?.label ?? "";

  return (
    <View style={screen}>
      <StatusBar style={solid ? "dark" : "light"} />
      <ProjectHero photoUrl={p.photo?.url ?? null} photoLabel={newest ? t.heroPhoto(when(newest.takenAt)) : t.noPhotos} scrollY={scrollY} />
      <View style={styles.floor} aria-hidden />
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        overScrollMode="always"
        contentContainerStyle={{ paddingTop: insets.top + HERO_HEIGHT - 240, flexGrow: 1 }}
      >
        <HeroTitle
          name={p.name}
          address={p.address}
          stamp={newest && onSite(newest.distanceM) ? t.onSiteAt(when(newest.takenAt)) : null}
        />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 120 }]}>
          {tab === "documents" ? (
            <DocumentsTab projectId={id} me={session?.user.id ?? ""} onToast={say} onAnswered={load} />
          ) : tab === "money" ? (
            <View style={styles.stack}>
              <BudgetCard glance={p.budget} role={p.role} owner={setup.owner}
                contractor={p.team.find((m) => m.role === "contractor")?.name ?? null}
                spentKobo={spent} onOpen={() => openStep("budget")} />
            </View>
          ) : tab !== "overview" ? (
            // shortcut: only Overview is built; the other tabs say so until their screens exist.
            <Text style={styles.soon}>{t.tabSoon(tabLabel)}</Text>
          ) : (
            <View style={styles.stack}>
              {budgetNote && (
                <SetupNote title={budgetStrings.setupTitle(budgetNote.other)} body={budgetStrings.setupBody(p.budgetTurns)}
                  action={p.budgetTurns ? { label: budgetStrings.setupOpen, onPress: () => openStep("budget") } : undefined} />
              )}
              {!building && (owner ? (
                <SetupCard
                  states={setup.states}
                  added={added}
                  contractor={setup.contractorLabel}
                  lede={!setup.ownerDone ? st.lede : !setup.asked ? st.ledeInvite : setup.contractor ? st.ledeChecking(setup.contractorLabel) : st.ledeJoining}
                  action={!setup.ownerDone
                    ? { label: st.continueTo(st.step[setup.next ?? "budget"]), onPress: () => openStep(setup.next ?? "budget") }
                    : !setup.asked ? { label: st.invite, invite: true, onPress: () => router.push({ pathname: "/project/[id]/invite", params: { id } }) } : null}
                  locked={!setup.ownerDone}
                  onOpen={openStep}
                />
              ) : p.role === "contractor" && setup.ownerDone ? (!p.setup.drawingsApproved &&
                <SetupNote title={st.askTitle(setup.owner)} body={st.askBody}
                  action={{ label: st.askOpen, onPress: () => router.push({ pathname: "/project/[id]/drawings", params: { id } }) }} />
              ) : (
                <SetupNote title={st.chipBeingSetUp} body={st.ownerBusy(setup.owner)} />
              ))}
              {building && current && (
                <Animated.View style={arrive(0)}>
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
                </Animated.View>
              )}
              {building && owner && review && (
                <Animated.View style={arrive(1)}>
                <ReviewCard
                  title={t.sentForReview(review.by, review.stageName)}
                  meta={t.reviewMeta(review.photos.length, when(review.sentAt), review.photos.every((x) => onSite(x.distanceM)))}
                  by={review.by}
                  thumbs={review.photos.map((x, i) => ({ url: x.url, label: t.photoOf(i + 1, review.photos.length) }))}
                  onOpen={openReview}
                />
                </Animated.View>
              )}
              {building && seesMoney && budget > 0 && (
                <Animated.View style={arrive(2)}>
                <MoneyCard
                  spentKobo={spent}
                  budgetKobo={budget}
                  alert={p.alerts > 0}
                  stage={current && current.budgetKobo ? { name: current.name, spentKobo: current.spentKobo, budgetKobo: current.budgetKobo } : null}
                  pendingKobo={p.pendingPaymentKobo}
                />
                </Animated.View>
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
      <ProjectTopBar name={p.name} scrollY={scrollY} solidAt={SOLID_AT} onBack={() => backOr("/home")} />
      {toast && <Toast key={toast} text={toast} bottom={insets.bottom + 100} />}
      <FloatingBar items={tabs} active={tab} onSelect={(k) => setTab(k as Tab)} />
    </View>
  );
}

const styles = StyleSheet.create({
  // The sheet runs to the bottom of the page, so its ground and shadow never stop short of the tab bar.
  sheet: { flexGrow: 1, marginTop: 22, borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingTop: 16, minHeight: 600,
    backgroundColor: color.ground, boxShadow: shadowUp },
  // Behind the sheet's end, so pulling past the bottom (iOS bounce) shows more sheet, not the screen behind.
  floor: { position: "absolute", left: 0, right: 0, bottom: 0, height: "40%", backgroundColor: color.ground },
  stack: { paddingHorizontal: 20, gap: 14 },
  h3: { fontSize: 17, fontWeight: "700", color: color.ink, paddingHorizontal: 22, paddingTop: 24, paddingBottom: 10 },
  soon: { fontSize: 15, color: color.cement, paddingHorizontal: 24, paddingTop: 24, lineHeight: 22 },
});
