import { router, useLocalSearchParams } from "expo-router";
import { Check, Clock, Eye, MessageSquare, Users, X } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { DecidePanel } from "@/features/documents/components/decide-panel";
import { DocPanel, DocPerson } from "@/features/documents/components/doc-panel";
import { DocTop } from "@/features/documents/components/doc-top";
import { VersionList } from "@/features/documents/components/version-list";
import { downloadDocument, fileLink, loadDocuments, MAX_BYTES, openDocument, reviewDocument, shareDocument, uploadDocument, type Doc } from "@/features/documents/repositories/document-repository";
import { canReplace, fixedAccess, formatOf, needsReview, reviewState, sees, type Decision } from "@/features/documents/utils/document-rules";
import { SubPageSkeleton } from "@/features/projects/components/screen-skeletons";
import { pickFile } from "@/infrastructure/file-picker";
import { AccessSwitch } from "@/shared/components/access-switch";
import { Chip } from "@/shared/components/chip";
import { DashError } from "@/shared/components/dash-states";
import { FieldError } from "@/shared/components/field-error";
import { Reveal } from "@/shared/components/motion";
import { PickTiles } from "@/shared/components/pick-tiles";
import { SubPage } from "@/shared/components/sub-page";
import { Toast } from "@/shared/components/toast";
import { useOnFocus } from "@/shared/hooks/use-on-focus";
import { useToast } from "@/shared/hooks/use-toast";
import { when } from "@/shared/utils/format";
import { backOr, projectHref } from "@/shared/utils/navigation";
import { dash, docs as t, projectSetup } from "@/strings";
import { color } from "@/theme";

// One paper: open it, download it, add a new version, and, by role, decide on it (contractor, drawings)
// or choose who sees it and see who opened it (owner). PRODUCT D41.
export default function DocumentPage() {
  const { id, type } = useLocalSearchParams<{ id: string; type: string }>();
  const { session } = useAuth();
  const me = session?.user.id ?? "";
  const insets = useSafeAreaInsets();
  const { data, failed, retry } = useOnFocus(useCallback(() => loadDocuments(id, me), [id, me]));
  const [picking, setPicking] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [shared, setShared] = useState<Record<string, boolean>>({}); // switches flipped on this visit
  const [error, setError] = useState<string | null>(null);
  const { toast, say } = useToast();

  const paper = data?.papers.find((p) => p.type === type);
  const preview = usePreview(paper?.versions[0]);
  if (failed || (data && !paper)) return <DashError message={t.loadFailed} retry={dash.tryAgain} onRetry={data ? () => backOr(projectHref(id)) : retry} />;
  if (!data || !paper) return <SubPageSkeleton />;

  const owner = data.role === "owner";
  const name = t.name(paper.type);
  const newest = paper.versions[0];
  const format = formatOf(newest.name);
  const state = reviewState(paper.section, newest.version, paper.reviews);
  const decision = paper.reviews.find((r) => r.version === newest.version);
  const contractor = data.team.find((m) => m.role === "contractor");
  const fail = (message = t.failed) => setError(message);

  const view = (doc: Doc) => {
    setError(null);
    if (formatOf(doc.name).kind === "pdf") return openDocument(doc).catch(() => fail(t.openFailed));
    router.push({ pathname: "/project/[id]/view", params: { id, doc: doc.id } });
  };
  async function replace(how: "camera" | "file") {
    setPicking(false);
    setError(null);
    const picked = await pickFile(how, paper!.type, true);
    if (picked === "denied") return fail(projectSetup.cameraDenied);
    if (!picked) return;
    if (picked.size && picked.size > MAX_BYTES) return fail(projectSetup.tooBig);
    setReplacing(true);
    try {
      await uploadDocument(id, paper!.type, picked.file);
      say(needsReview(paper!.section) && contractor ? t.replacedReview(newest.version + 1, contractor.name) : t.replacedToast(newest.version + 1));
      retry();
    } catch { fail(projectSetup.uploadFailed); } finally { setReplacing(false); }
  }
  async function share(userId: string, who: string, on: boolean) {
    setError(null);
    setShared((s) => ({ ...s, [userId]: on }));
    try {
      await shareDocument(id, paper!.type, userId, on);
      say(t.sharedToast(who, name, on));
    } catch {
      setShared(({ [userId]: _, ...rest }) => rest);
      fail();
    }
  }
  async function decide(d: Decision, note: string | null) {
    try {
      await reviewDocument(newest.id, d, note);
      say(d === "approved" ? t.approvedToast(name) : d === "rejected" ? t.rejectedToast(name) : t.changesToast(data!.owner));
      setTimeout(retry, 900); // let the button's pulse land first (UI19 rule 1)
      return true;
    } catch { return false; }
  }

  const statusChip = state === "approved" ? <Chip tone="approved" icon={<Check size={13} color={color.approved} strokeWidth={2.6} aria-hidden />}>{t.approvedBy(decision?.by ?? "")}</Chip>
    : state === "rejected" ? <Chip tone="problem" icon={<X size={13} color={color.problem} strokeWidth={2.6} aria-hidden />}>{t.rejectedBy(decision?.by ?? "")}</Chip>
    : state === "changes" ? <Chip tone="waiting" icon={<MessageSquare size={13} color={color.waiting} aria-hidden />}>{t.changesBy(decision?.by ?? "")}</Chip>
    : state === "waiting" ? <Chip tone="waiting" icon={<Clock size={13} color={color.waiting} aria-hidden />}>
      {data.role === "contractor" ? t.yourTurn : contractor ? t.waitingOn(contractor.name) : t.waitingOnContractor}</Chip>
    : null;
  const history = paper.reviews.filter((r) => r.version < newest.version && r.note).map((r) => ({ version: r.version, note: r.note ?? "" }));
  const views = data.views[newest.id] ?? [];

  return (
    <View style={styles.fill}>
      <SubPage backTo={projectHref(id)} title={name} intro={t.section[paper.section]}>
        <DocTop format={format} previewUrl={preview} canReplace={canReplace(paper.section, data.role)} replacing={replacing}
          onView={() => view(newest)} onDownload={() => downloadDocument(newest).catch(() => fail(t.openFailed))}
          onReplace={() => setPicking((p) => !p)}
          tags={<>
            <Reveal key={newest.id} ground={color.ground}><Chip tone="neutral">{t.version(newest.version)}</Chip></Reveal>
            <Chip tone="neutral">{t.added(when(newest.addedAt), newest.byMe ? t.you : t.first(newest.by))}</Chip>
            {statusChip}
          </>} />
        {picking && <Reveal ground={color.ground}><PickTiles onPick={replace} fileHint={t.chooseAny} /></Reveal>}
        <FieldError text={error} />

        {data.role === "contractor" && state === "waiting" && (
          <DecidePanel key={newest.id} owner={data.owner} version={newest.version} history={history} onDecide={decide} />
        )}
        {needsReview(paper.section) && !(data.role === "contractor" && state === "waiting") && (
          <DocPanel Icon={Users} title={t.approval}>
            <Text style={styles.lede}>{state === "approved" ? t.approvalLine.approved(decision?.by ?? "", newest.version, when(decision?.at ?? newest.addedAt))
              : state === "rejected" ? t.approvalLine.rejected(decision?.by ?? "", newest.version)
              : state === "changes" ? t.approvalLine.changes(decision?.by ?? "", newest.version)
              : t.approvalLine.waiting(contractor?.name ?? t.waitingOnContractor, newest.version)}</Text>
            {state === "changes" && decision?.note && <Text style={styles.quote}>“{decision.note}”</Text>}
            {history.map((h) => <Text key={h.version} style={styles.quote}>{t.pastNote(h.version, h.note)}</Text>)}
          </DocPanel>
        )}

        {owner && data.team.length > 0 && (
          <DocPanel Icon={Eye} title={t.whoSees} note={paper.section === "ownership" || paper.section === "survey" ? t.privateNote : undefined}>
            {data.team.map((m, i) => {
              const fixed = fixedAccess(paper.section, m.role);
              const on = shared[m.id] ?? sees(paper.section, m.role, m.seesAllPapers, data.access[paper.type]?.[m.id]);
              return (
                <DocPerson key={m.id} first={i === 0} name={m.name} colour={m.colour}
                  detail={fixed ? `${dash.role[m.role] ?? m.role}. ${t.approvesThis}` : dash.role[m.role] ?? m.role}>
                  <AccessSwitch on={on} disabled={fixed} label={t.canSee(m.name, name)} onChange={(next) => share(m.id, m.name, next)} />
                </DocPerson>
              );
            })}
          </DocPanel>
        )}
        {owner && (
          <DocPanel Icon={Eye} title={t.opened}>
            {views.length === 0 && <Text style={styles.lede}>{t.nobodyOpened}</Text>}
            {views.map((v, i) => (
              <DocPerson key={v.name} first={i === 0} name={v.name} colour={v.colour} detail={t.openedTimes(v.times, when(v.last))} />
            ))}
          </DocPanel>
        )}
        <DocPanel Icon={Clock} title={t.versions}>
          <VersionList onOpen={(docId) => { const v = paper.versions.find((x) => x.id === docId); if (v) view(v); }}
            versions={paper.versions.map((v) => ({ id: v.id, version: v.version, line: t.added(when(v.addedAt), v.byMe ? t.you : t.first(v.by)) }))} />
        </DocPanel>
        <Text style={styles.note}>{projectSetup.notVerified}</Text>
      </SubPage>
      {toast && <Toast key={toast} text={toast} bottom={insets.bottom + 16} />}
    </View>
  );
}

// Android's WebView can't draw a PDF, so there the format tile stays and a tap opens the browser.
const previewable = (name: string) => { const kind = formatOf(name).kind; return kind === "image" || (kind === "pdf" && Platform.OS === "ios"); };

/** A short link to draw the newest version in the card. Fetching it logs a view: the person sees the paper. */
function usePreview(doc: Doc | undefined) {
  const [preview, setPreview] = useState<{ id: string; url: string } | null>(null);
  const id = doc?.id, path = doc?.path, name = doc?.name;
  useEffect(() => {
    if (!id || !path || !name || !previewable(name)) return;
    let live = true; // a stale link (a newer version landed) never replaces the current one
    fileLink({ id, path }).then((url) => { if (live) setPreview({ id, url }); }, () => {}); // no preview: the tile stays
    return () => { live = false; };
  }, [id, path, name]);
  return preview && preview.id === id ? preview.url : null;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  lede: { fontSize: 14, lineHeight: 20, color: color.cement },
  quote: { fontSize: 13, lineHeight: 19, color: color.waiting, backgroundColor: color.waitingBg, borderRadius: 10, padding: 10, marginTop: 6 },
  note: { fontSize: 13, lineHeight: 19, color: color.cement, paddingHorizontal: 4 },
});
