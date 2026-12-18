import { router } from "expo-router";
import { Check, Clock, Folder, Landmark, Lock, Map as MapIcon, MessageSquare, Plus, Ruler, Stamp, X, type LucideIcon } from "lucide-react-native";
import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { DocRow, LockedRow } from "@/features/documents/components/doc-row";
import { RequestCard } from "@/features/documents/components/request-card";
import { askDocument, loadDocuments, shareDocument, type Paper } from "@/features/documents/repositories/document-repository";
import { formatOf, reviewState, SECTION_ORDER, sees, type Section } from "@/features/documents/utils/document-rules";
import { SetupNote } from "@/features/setup/components/setup-note";
import { Chip } from "@/shared/components/chip";
import { DashError } from "@/shared/components/dash-states";
import { Faces } from "@/shared/components/faces";
import { FieldError } from "@/shared/components/field-error";
import { Press } from "@/shared/components/motion";
import { Bone, Skeleton, TextBone } from "@/shared/components/skeleton";
import { useOnFocus } from "@/shared/hooks/use-on-focus";
import { when } from "@/shared/utils/format";
import { dash, docs as t } from "@/strings";
import { card, color } from "@/theme";

const ICON: Record<Section, LucideIcon> = { ownership: Landmark, survey: MapIcon, drawings: Ruler, permits: Stamp, other: Folder };

// The Documents tab: every paper by section, shaped by who is looking (PRODUCT D41). The owner sees all,
// who can see each paper and who asked; the contractor sees what waits on them; others see what's shared
// and can ask for the rest. Data comes from document-repository; this arranges it.
export function DocumentsTab({ projectId, me, onToast, onAnswered }: {
  projectId: string; me: string; onToast: (text: string) => void; onAnswered: () => void;
}) {
  const { data, failed, retry } = useOnFocus(useCallback(() => loadDocuments(projectId, me), [projectId, me]));
  const [asked, setAsked] = useState<Set<string>>(new Set()); // asked on this visit, before the reload
  const [error, setError] = useState<string | null>(null);

  if (failed) return <DashError message={t.loadFailed} retry={dash.tryAgain} onRetry={retry} />;
  if (!data) return <TabSkeleton />;

  const owner = data.role === "owner";
  const contractor = data.team.find((m) => m.role === "contractor");
  const open = (type: string) => router.push({ pathname: "/project/[id]/document", params: { id: projectId, type } });

  async function answer(userId: string, who: string, type: string, allow: boolean) {
    setError(null);
    try {
      await shareDocument(projectId, type, userId, allow);
      onToast(allow ? t.allowed(who, t.name(type)) : t.declined(who));
      setTimeout(() => { retry(); onAnswered(); }, allow ? 450 : 0); // let the pulse land before the card goes (UI19 rule 1)
    } catch { setError(t.failed); }
  }
  async function ask(type: string) {
    setError(null);
    setAsked((s) => new Set(s).add(type));
    try { await askDocument(projectId, type); } catch {
      setAsked((s) => { const n = new Set(s); n.delete(type); return n; });
      setError(t.failed);
    }
  }

  const status = (p: Paper) => {
    const state = reviewState(p.section, p.versions[0].version, p.reviews);
    if (!state) return null;
    const by = p.reviews.find((r) => r.version === p.versions[0].version)?.by ?? contractor?.name ?? "";
    if (state === "approved") return <Chip tone="approved" icon={<Check size={13} color={color.approved} strokeWidth={2.6} aria-hidden />}>{t.approvedBy(by)}</Chip>;
    if (state === "rejected") return <Chip tone="problem" icon={<X size={13} color={color.problem} strokeWidth={2.6} aria-hidden />}>{t.rejectedBy(by)}</Chip>;
    if (state === "changes") return <Chip tone="waiting" icon={<MessageSquare size={13} color={color.waiting} aria-hidden />}>{t.changesBy(by)}</Chip>;
    const line = data.role === "contractor" ? t.yourTurn : contractor ? t.waitingOn(contractor.name) : t.waitingOnContractor;
    return <Chip tone="waiting" icon={<Clock size={13} color={color.waiting} aria-hidden />}>{line}</Chip>;
  };
  const seers = (p: Paper) => data.team.filter((m) => sees(p.section, m.role, m.seesAllPapers, data.access[p.type]?.[m.id]));
  const waiting = data.role === "contractor"
    ? data.papers.filter((p) => reviewState(p.section, p.versions[0].version, p.reviews) === "waiting") : [];
  const answer0 = data.answers[0];
  const seenCount = data.papers.length;
  const total = seenCount + data.locked.length;

  return (
    <View style={styles.tab}>
      <View style={styles.head}>
        <View style={styles.grow}>
          <Text style={styles.h2} accessibilityRole="header">{t.title}</Text>
          <Text style={styles.sub}>{owner ? t.count(total) : t.sharedCount(seenCount, total)}</Text>
        </View>
        {(owner || data.role === "contractor") && (
          <Press onPress={() => router.push({ pathname: "/project/[id]/add-document", params: { id: projectId } })}
            accessibilityRole="button" accessibilityLabel={t.addLabel} style={styles.add}>
            <Plus size={20} color={color.white} strokeWidth={2.4} aria-hidden />
            <Text style={styles.addText}>{t.add}</Text>
          </Press>
        )}
      </View>

      <FieldError text={error} />

      {owner && data.requests.map((r) => (
        <RequestCard key={`${r.userId}-${r.type}`} who={r.name} role={dash.role[r.role] ?? r.role} paper={t.name(r.type)}
          when={when(r.at)} colour={r.colour} onAnswer={(allow) => answer(r.userId, r.name, r.type, allow)} />
      ))}
      {waiting.length > 0 && (
        <SetupNote title={t.needsYou(waiting.length)} body={t.needsYouBody(t.name(waiting[0].type), waiting[0].versions[0].version, data.owner)}
          action={{ label: waiting.length === 1 ? t.check : t.checkFirst, onPress: () => open(waiting[0].type) }} />
      )}
      {!owner && answer0 && (
        <SetupNote title={answer0.granted ? t.answerYes(data.owner, t.name(answer0.type)) : t.answerNo(data.owner, t.name(answer0.type))}
          body={answer0.granted ? t.answerYesBody : t.answerNoBody} />
      )}

      {total === 0 && <Text style={styles.empty}>{owner ? t.emptyOwner : t.empty}</Text>}

      {SECTION_ORDER.map((section) => {
        const papers = data.papers.filter((p) => p.section === section);
        const locked = data.locked.filter((p) => p.section === section);
        if (!papers.length && !locked.length) return null;
        const Icon = ICON[section];
        return (
          <View key={section} style={styles.section}>
            <View style={styles.sectionHead}>
              <View style={styles.icon}><Icon size={20} color={color.purple} aria-hidden /></View>
              <View style={styles.grow}>
                <Text style={styles.sectionName} accessibilityRole="header">{t.section[section]}</Text>
                {owner && <Text style={styles.sub}>{t.seen[section]}</Text>}
              </View>
              {!owner && locked.length > 0 && <Text style={styles.count}>{t.sectionCount(papers.length, papers.length + locked.length)}</Text>}
            </View>
            <View style={[card, styles.list]}>
              {papers.map((p, i) => {
                const v = p.versions[0];
                const who = seers(p);
                const names = who.map((m) => m.name);
                return (
                  <DocRow key={p.type} first={i === 0} name={t.name(p.type)} format={formatOf(v.name)}
                    meta={t.meta(v.version, when(v.addedAt), v.byMe ? t.you : t.first(v.by))}
                    status={status(p) ?? (owner && !names.length ? <Chip tone="neutral" icon={<Lock size={12} color={color.cement} aria-hidden />}>{t.onlyYou}</Chip> : null)}
                    label={`${t.open(t.name(p.type))}. ${t.meta(v.version, when(v.addedAt), v.by)}${owner ? `. ${names.length ? t.sharedWith(names.join(", ")) : t.onlyYou}` : ""}`}
                    trailing={owner && names.length ? <Faces people={who} /> : undefined}
                    onPress={() => open(p.type)} />
                );
              })}
              {locked.map((p, i) => {
                const state = asked.has(p.type) || p.asked ? "asked" : p.declined ? "declined" : "ask";
                return (
                  <LockedRow key={p.type} first={papers.length + i === 0} name={t.name(p.type)} ask={state}
                    line={state === "asked" ? t.askedLine(data.owner) : state === "declined" ? t.declinedLine(data.owner) : t.lockedLine(data.owner)}
                    onAsk={() => ask(p.type)} />
                );
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
}

function TabSkeleton() {
  return (
    <Skeleton style={styles.tab}>
      <TextBone size={22} w="40%" />
      {[0, 1].map((s) => (
        <View key={s} style={[card, styles.list, styles.bones]}>
          {[0, 1].map((i) => (
            <View key={i} style={styles.boneRow}>
              <Bone w={44} h={52} r={10} />
              <View style={styles.grow}><TextBone size={15} w="70%" /><TextBone size={12} w="45%" /></View>
            </View>
          ))}
        </View>
      ))}
    </Skeleton>
  );
}

const styles = StyleSheet.create({
  tab: { paddingHorizontal: 20, gap: 14 },
  head: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 2 },
  grow: { flex: 1, minWidth: 0 },
  h2: { fontSize: 22, fontWeight: "800", color: color.ink, letterSpacing: -0.3 },
  sub: { fontSize: 13, color: color.cement, marginTop: 2, lineHeight: 18 },
  add: { minHeight: 48, borderRadius: 24, paddingLeft: 12, paddingRight: 16, backgroundColor: color.purple, flexDirection: "row",
    alignItems: "center", gap: 6 },
  addText: { fontSize: 15, fontWeight: "700", color: color.white },
  empty: { fontSize: 15, lineHeight: 22, color: color.cement, paddingHorizontal: 2 },
  section: { marginTop: 8, gap: 10 },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 2 },
  icon: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: color.pill },
  sectionName: { fontSize: 16, fontWeight: "700", color: color.ink },
  count: { fontSize: 13, color: color.cement },
  list: { paddingHorizontal: 14, paddingVertical: 2, borderRadius: 22 },
  bones: { gap: 0 },
  boneRow: { flexDirection: "row", gap: 12, alignItems: "center", minHeight: 76 },
});
