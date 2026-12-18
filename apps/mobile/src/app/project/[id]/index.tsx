import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Clock, FileText, Images, Layers, LayoutGrid, MapPin, Settings, TriangleAlert, Wallet } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedReaction, useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { BudgetCard } from "@/features/budget/components/budget-card";
import { MoneyCard } from "@/features/budget/components/money-card";
import { DocumentsTab } from "@/features/documents/components/documents-tab";
import { FromSite } from "@/features/photos/components/from-site";
import { retryUpload, takePosted, useUploads } from "@/features/photos/hooks/use-uploads";
import { takeSitePhoto } from "@/features/photos/services/site-photo-service";
import type { Photo } from "@/features/photos/types/photo.types";
import { OVERVIEW_PHOTOS, rowOrder, withUploads } from "@/features/photos/utils/photo-view";
import { IssueRow } from "@/features/projects/components/issue-row";
import { ProgressCard } from "@/features/projects/components/progress-card";
import { HERO_HEIGHT, HeroTitle, ProjectHero } from "@/features/projects/components/project-hero";
import { ProjectTopBar } from "@/features/projects/components/project-top-bar";
import { ProjectSkeleton } from "@/features/projects/components/screen-skeletons";
import { loadProject } from "@/features/projects/repositories/project-repository";
import type { ProjectSummary } from "@/features/projects/types/project.types";
import { progress } from "@/features/projects/utils/progress";
import { ReviewCard } from "@/features/reviews/components/review-card";
import { loadReview, type Review } from "@/features/reviews/repositories/review-repository";
import { SetupCard } from "@/features/setup/components/setup-card";
import { SetupNote } from "@/features/setup/components/setup-note";
import { SECTIONS, STEPS, type StepKey } from "@/features/setup/utils/setup";
import { isBuilding, setupFor } from "@/features/setup/utils/setup-view";
import { onSite } from "@/features/site/utils/site-geo";
import { TeamRow } from "@/features/team/components/team-row";
import type { ProjectTab } from "@/features/updates/utils/updates";
import { DashError } from "@/shared/components/dash-states";
import { FloatingBar, type BarItem } from "@/shared/components/floating-bar";
import { useArrive } from "@/shared/components/motion";
import { Toast } from "@/shared/components/toast";
import { useToast } from "@/shared/hooks/use-toast";
import { when } from "@/shared/utils/format";
import { backOr } from "@/shared/utils/navigation";
import { budget as budgetStrings, dash as t, projectMenu as pm, projectSetup as st, site as siteStrings, sitePhotos as sp } from "@/strings";
import { color, screen, shadowUp } from "@/theme";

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
  const [landed, setLanded] = useState<string | null>(null); // a photo just posted from the From site row
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<Tab>(startTab && BUILT.includes(startTab) ? startTab : "overview");
  const { toast, say } = useToast();
  const [solid, setSolid] = useState(false);
  const [arrived, setArrived] = useState(false); // the build just took over from setup, while this screen was open
  const arrive = useArrive(arrived);
  const approvedBefore = useRef<number>(undefined);
  const buildingBefore = useRef<boolean>(undefined);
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
        say(t.approvedToast(done?.name ?? ""));
      }
      approvedBefore.current = at.approved;
      // Setup just finished (the contractor marked the site): say so once, and the overview cards rise into place.
      const building = isBuilding(p.project);
      if (buildingBefore.current === false && building) {
        say(st.setUpToast);
        setArrived(true);
        setTimeout(() => setArrived(false), 1000); // so switching tabs later doesn't replay it
      }
      buildingBefore.current = building;
      setLanded(takePosted());
      setData({ ...p, review });
    }, () => live && setFailed(true));
    return () => { live = false; };
  }, [id, session?.user.id, say]);
  useFocusEffect(load);

  // A photo going up shows where it will land; when the server has it, reload so it's there for good, with a success tick.
  const { uploads, posted } = useUploads(id);
  const uploading = useMemo(() => new Map(uploads.flatMap((u) => (u.state === "posted" ? [] : [[u.id, u.state] as const]))), [uploads]);
  const postedBefore = useRef(posted);
  useEffect(() => {
    if (posted > postedBefore.current) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      load();
    }
    postedBefore.current = posted;
  }, [posted, load]);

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
  const contractor = p.team.find((m) => m.role === "contractor");
  const ownerColour = p.team.find((m) => m.role === "owner")?.colour ?? null;
  const canTake = (owner || p.role === "contractor") && p.setup.sitePinned;
  const openReview = () => router.push({ pathname: "/project/[id]/review", params: { id } });
  const openPhotos = () => router.push({ pathname: "/project/[id]/photos",
    params: { id, current: String(current?.position ?? ""), take: canTake ? "1" : "" } });
  const takePhoto = async () => { if (!(await takeSitePhoto(id))) say(sp.cameraDenied); };
  const setup = setupFor(p);
  const building = isBuilding(p);
  // The budget is being agreed (the owner proposed it and the contractor is on the project), or a change waits on you (PRODUCT D42).
  const agreeingBudget = p.setup.budgetApproved && !p.setup.budgetAgreed && setup.contractor && (owner || p.role === "contractor");
  const budgetNote = agreeingBudget || p.budgetTurns > 0 ? budgetNoteText(p, owner ? setup.contractorLabel : setup.owner) : null;
  const openStep = (k: StepKey) => k === "budget"
    ? router.push({ pathname: "/project/[id]/budget", params: { id } })
    : router.push({ pathname: "/project/[id]/papers/[section]", params: { id, section: k } });
  const added = Object.fromEntries(STEPS.map((k) => [k, k === "budget" ? 0
    : SECTIONS[k].slots.filter((x) => p.setup.types.has(x.type)).length])) as Record<StepKey, number>;

  const tabs: BarItem[] = [
    { key: "overview", label: t.overview, Icon: LayoutGrid },
    { key: "stages", label: t.stages, Icon: Layers, badge: owner ? p.reviews : 0 },
    { key: "issues", label: t.issues, Icon: TriangleAlert, badge: p.openIssues.length, badgeTone: "problem" },
    ...(seesMoney ? [{ key: "money", label: t.money, Icon: Wallet, badge: p.budgetTurns }] : []),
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
                contractor={contractor?.name ?? null}
                colours={{ owner: ownerColour, contractor: contractor?.colour ?? null }}
                spentKobo={spent} onOpen={() => openStep("budget")} />
            </View>
          ) : tab !== "overview" ? (
            // shortcut: only Overview is built; the other tabs say so until their screens exist.
            <Text style={styles.soon}>{t.tabSoon(tabLabel)}</Text>
          ) : (
            <View style={styles.stack}>
              {p.role === "contractor" && !p.sitePinned && (
                <SetupNote Icon={MapPin} title={siteStrings.noteTitle} body={siteStrings.noteBody}
                  action={{ label: siteStrings.noteOpen, onPress: () => router.push({ pathname: "/project/[id]/site", params: { id } }) }} />
              )}
              {p.drawingsTurn && (
                <SetupNote title={st.askTitle(setup.owner)} body={st.askBody}
                  action={{ label: st.askOpen, onPress: () => router.push({ pathname: "/project/[id]/drawings", params: { id } }) }} />
              )}
              {budgetNote && (
                <SetupNote title={budgetNote.title} body={budgetNote.body}
                  action={p.budgetTurns ? { label: budgetStrings.setupOpen, onPress: () => openStep("budget") } : undefined} />
              )}
              {!building && (owner ? (
                <SetupCard
                  states={setup.states}
                  added={added}
                  lede={!setup.ownerDone ? st.lede : !setup.asked ? st.ledeInvite : setup.contractor ? st.ledeMarking(setup.contractorLabel) : st.ledeJoining}
                  action={!setup.ownerDone
                    ? { label: st.continueTo(st.step[setup.next ?? "budget"]), onPress: () => openStep(setup.next ?? "budget") }
                    : !setup.asked ? { label: st.invite, invite: true, onPress: () => router.push({ pathname: "/project/[id]/invite", params: { id } }) } : null}
                  locked={!setup.ownerDone}
                  onOpen={openStep}
                />
              ) : p.role === "contractor" && setup.ownerDone ? null /* only the site is left: its note is above */ : (
                <SetupNote title={st.chipBeingSetUp} body={st.ownerBusy(setup.owner)} />
              ))}
              {building && owner && setup.contractor && !p.setup.drawingsApproved && (
                <SetupNote Icon={Clock} title={st.checking(setup.contractorLabel)} body={st.checkingBody} />
              )}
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
                  byColour={review.byColour}
                  thumbs={review.photos.map((x, i) => ({ url: x.url, label: t.photoOf(i + 1, review.photos.length) }))}
                  onOpen={openReview}
                />
                </Animated.View>
              )}
              {building && seesMoney && budget > 0 && (
                <Animated.View style={arrive(2)}>
                <MoneyCard
                  projectId={id}
                  stages={p.stages}
                  current={current ? { id: current.id, name: current.name } : null}
                  alert={p.alerts > 0}
                  pendingKobo={p.pendingPaymentKobo}
                />
                </Animated.View>
              )}
            </View>
          )}
          {tab === "overview" && (canTake || recent.length > 0) && (
            <FromSite
              projectId={id}
              photos={rowOrder(withUploads(recent, uploads), current?.position ?? null).slice(0, OVERVIEW_PHOTOS)}
              uploading={uploading}
              onRetry={retryUpload}
              stage={current ? { name: current.name, position: current.position } : null}
              canTake={canTake}
              landed={landed}
              onTake={takePhoto}
              onSeeAll={openPhotos}
              onOpen={(photo) => router.push({ pathname: "/project/[id]/site-photo", params: { id, photo } })}
            />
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
              <TeamRow people={p.team.map((m) => ({ name: m.name, colour: m.colour, role: t.role[m.role] ?? m.role }))} />
            </>
          )}
        </View>
      </Animated.ScrollView>
      {toast && <Toast key={toast} text={toast} bottom={insets.bottom + 100} />}
      <FloatingBar items={tabs} active={tab} onSelect={(k) => setTab(k as Tab)} />
      {/* Last, so its menu dims the tab bar too. */}
      <ProjectTopBar name={p.name} scrollY={scrollY} solidAt={SOLID_AT} onBack={() => backOr("/home")} actions={[
        { key: "map", label: pm.map, hint: pm.mapHint, Icon: MapPin, onPress: () => router.push({ pathname: "/project/[id]/site", params: { id, view: "1" } }) },
        { key: "photos", label: pm.photos, hint: pm.photosHint, Icon: Images, onPress: openPhotos },
        { key: "settings", label: pm.settings, hint: pm.settingsHint, Icon: Settings, onPress: () => router.push({ pathname: "/project/[id]/settings", params: { id } }) },
      ]} />
    </View>
  );
}

/** The Overview note for the budget: agreeing it at first, or a change waiting on you once it's agreed. */
function budgetNoteText(p: Pick<ProjectSummary, "budget" | "budgetTurns" | "setup">, other: string) {
  const { next } = p.budget;
  if (!p.setup.budgetAgreed || next.kind !== "yourChanges") {
    return { title: budgetStrings.setupTitle(other), body: budgetStrings.setupBody(p.budgetTurns) };
  }
  const body = next.n === 1 ? budgetStrings.card.next.yourChange(next.stage) : budgetStrings.card.next.yourChanges(next.n);
  return { title: budgetStrings.changeTitle, body };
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
