import {
  Check, ChevronRight, Clock, Eye, Landmark, Lock, Map as MapIcon, PencilRuler, Stamp, UserCheck, UserPlus, Wallet, type LucideIcon,
} from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { Chip, type Tone } from "@/components/chip";
import { Press } from "@/components/motion";
import { SetupFooting } from "@/components/setup-footing";
import { SolidButton } from "@/components/solid-button";
import { SECTIONS, STEPS, type Seen, type StepKey, type StepState } from "@/lib/setup";
import { projectSetup as t } from "@/strings";
import { card, color } from "@/theme";

const ICON: Record<StepKey, LucideIcon> = { budget: Wallet, ownership: Landmark, survey: MapIcon, drawings: PencilRuler, permits: Stamp };
const SEEN_ICON: Record<Seen, LucideIcon> = { owner: Lock, contractor: Eye, approves: UserCheck };
const seenOf = (k: StepKey): Seen => (k === "budget" ? "contractor" : SECTIONS[k].seen); // contractors can see money (DM10)

// The owner's setup on Overview: the foundation, one row per step with who sees it, and one main action (Hick's law).
export function SetupCard({ states, added, contractor, lede, action, locked, onOpen }: {
  states: Record<StepKey, StepState>;
  added: Record<StepKey, number>; // papers in so far, per section
  contractor: string;
  lede: string;
  action: { label: string; onPress: () => void; invite?: boolean } | null; // none while waiting on the contractor
  locked: boolean; // the invite isn't open yet
  onOpen: (step: StepKey) => void;
}) {
  const done = STEPS.filter((k) => states[k] === "done").length;
  return (
    <View style={styles.stack}>
      <View style={[card, styles.card]}>
        <Text style={styles.title} accessibilityRole="header">{t.title}</Text>
        <Text style={styles.lede}>{lede}</Text>
        <SetupFooting states={STEPS.map((k) => states[k])} label={t.footingLabel(done)} large />
        <View>
          {STEPS.map((k, i) => (
            <StepRow key={k} step={k} state={states[k]} added={added[k]} contractor={contractor} first={i === 0} onPress={() => onOpen(k)} />
          ))}
        </View>
        {action && <SolidButton label={action.label} onPress={action.onPress} Icon={action.invite ? UserPlus : undefined} />}
      </View>
      {locked && (
        <View style={[card, styles.locked]}>
          <View style={styles.lockIcon}><UserPlus size={20} color={color.cement} aria-hidden /></View>
          <View style={styles.grow}>
            <Text style={styles.rowTitle}>{t.invite}</Text>
            <Text style={styles.muted}>{t.lockedBody}</Text>
          </View>
        </View>
      )}
    </View>
  );
}

function status(step: StepKey, state: StepState, added: number, contractor: string): { text: string; tone: Tone; Icon?: LucideIcon } {
  if (state === "done") return { text: t.status.done, tone: "approved", Icon: Check };
  if (state === "waiting") return { text: t.status.waiting(contractor), tone: "waiting", Icon: Clock };
  if (state === "added") return { text: t.status.added, tone: "neutral", Icon: Check };
  if (step === "budget") return { text: t.status.notSet, tone: "neutral" };
  return { text: added ? t.status.some(added) : t.status.needed, tone: "neutral" };
}

function StepRow({ step, state, added, contractor, first, onPress }: {
  step: StepKey; state: StepState; added: number; contractor: string; first: boolean; onPress: () => void;
}) {
  const Icon = ICON[step];
  const Seen = SEEN_ICON[seenOf(step)];
  const s = status(step, state, added, contractor);
  const done = state === "done";
  return (
    <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={`${t.step[step]}. ${t.seen[seenOf(step)]}. ${s.text}.`}
      style={[styles.row, !first && styles.divided]}>
      <View style={[styles.icon, done && styles.iconDone]}><Icon size={20} color={done ? color.approved : color.purple} aria-hidden /></View>
      <View style={styles.grow}>
        <Text style={styles.rowTitle}>{t.step[step]}</Text>
        <View style={styles.who}>
          <Seen size={13} color={color.cement} aria-hidden />
          <Text style={styles.muted}>{t.seen[seenOf(step)]}</Text>
        </View>
        <View style={styles.status}><Chip tone={s.tone} icon={s.Icon && <s.Icon size={13} color={s.tone === "neutral" ? color.cement : s.tone === "approved" ? color.approved : color.waiting} strokeWidth={2.6} aria-hidden />}>{s.text}</Chip></View>
      </View>
      <ChevronRight size={18} color={color.cement} aria-hidden />
    </Press>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 14 },
  card: { padding: 18, gap: 8 },
  title: { fontSize: 19, fontWeight: "700", color: color.ink, letterSpacing: -0.2 },
  lede: { fontSize: 14, lineHeight: 20, color: color.cement },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64, paddingVertical: 12 },
  divided: { borderTopWidth: 1, borderTopColor: color.line },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: color.pill },
  iconDone: { backgroundColor: color.approvedBg },
  grow: { flex: 1 },
  rowTitle: { fontSize: 15, fontWeight: "700", color: color.ink },
  who: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  status: { flexDirection: "row", marginTop: 8 }, // under the name, so a long name in the chip never squeezes it
  muted: { fontSize: 12, color: color.cement, lineHeight: 17 },
  locked: { flexDirection: "row", gap: 12, padding: 16, alignItems: "flex-start" },
  lockIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: color.line },
});
