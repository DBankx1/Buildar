import { Check, ChevronRight, Wallet } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import Animated, { Keyframe, LayoutAnimationConfig } from "react-native-reanimated";
import { BudgetSlabs } from "@/features/budget/components/budget-slabs";
import type { BudgetGlance, BudgetNext, BudgetPhase } from "@/features/budget/utils/budget-rules";
import { Avatar } from "@/shared/components/avatar";
import { Chip, type Tone } from "@/shared/components/chip";
import { EASE_OUT, EASE_OUT_FN, GROW, Press, Pulse, Swap } from "@/shared/components/motion";
import { naira } from "@/shared/utils/naira";
import { budget as b } from "@/strings";
import { card, color } from "@/theme";

const t = b.card;
const TONE: Record<BudgetPhase, Tone> = { unset: "neutral", proposed: "neutral", agreeing: "neutral", signing: "neutral", agreed: "approved" };
// Rule 5: "Action required" is uncovered left to right by a cover of the card's colour sliding off it.
const UNCOVER = new Keyframe({ 0: { transform: [{ translateX: 0 }] }, 100: { transform: [{ translateX: 400 }], easing: EASE_OUT_FN } }).duration(420);

function nextLine(next: BudgetNext, other: string, party: boolean) {
  switch (next.kind) {
    case "propose": return t.next.propose;
    case "awaitContractor": return party ? t.next.awaitContractor : t.next.awaitContractorViewer;
    case "yourStages": return t.next.yourStages(next.n);
    case "theirStages": return t.next.theirStages(other, next.n);
    case "hold": return next.theyHeld ? t.next.theyHeld(other) : t.next.hold;
    case "awaitHold": return t.next.awaitHold(other);
    case "yourChanges": return next.n === 1 ? t.next.yourChange(next.stage) : t.next.yourChanges(next.n);
    case "theirChanges": return party ? t.next.theirChanges(other, next.n) : t.next.changesViewer(next.n);
    case "following": return t.next.following;
    case "agreed": return party ? t.next.agreed(other) : t.next.agreedViewer;
  }
}

// The Money tab's budget at a glance: the amount, how far the agreement has got, and what happens next. When something
// waits on the reader it says "Action required" and the foot turns orange. The whole card opens the budget (rule 9:
// no buttons of its own). Nothing animates when the tab opens; only a change to the budget moves it (rule 7).
export function BudgetCard({ glance, role, owner, contractor, colours, spentKobo, onOpen }: {
  glance: BudgetGlance;
  role: string; // the reader's role on the project
  owner: string;
  contractor: string | null; // null until they join
  colours: { owner: string | null; contractor: string | null }; // their saved avatar colours
  spentKobo: number;
  onOpen: () => void;
}) {
  const { phase, totalKobo, agreed, slabs, next, act } = glance;
  const party = role === "owner" || role === "contractor";
  const other = role === "owner" ? contractor ?? "" : owner;
  const sub = !contractor ? (role === "owner" ? t.yourProposal : t.ownerAlone(owner))
    : party ? t.withOther(other) : t.between(owner, contractor);
  const foot = nextLine(next, other, party);
  const amount = phase === "unset" ? "" : naira(totalKobo);
  const spending = phase === "agreed";
  const side = spending ? { value: naira(spentKobo), caption: t.spentSoFar }
    : phase === "proposed" ? { value: String(slabs.length), caption: t.stages(slabs.length) }
    : phase === "unset" ? null : { value: t.agreedOf(agreed, slabs.length), caption: t.stagesAgreed };
  const share = Math.min(1, totalKobo ? spentKobo / totalKobo : 0);

  return (
    <LayoutAnimationConfig skipEntering skipExiting>
      <Press onPress={onOpen} accessibilityRole="button" accessibilityHint={t.hint}
        accessibilityLabel={t.a11y(t.label[phase], amount, act, foot)}>
        {/* Rule 1: the card pulses green once when both people agree the budget. */}
        <Pulse when={spending} style={[card, styles.card]}>
          <View style={styles.top}>
            <View style={styles.icon} aria-hidden><Wallet size={22} color={color.purple} /></View>
            <View style={styles.titles}>
              <Text style={styles.title}>{t.title}</Text>
              <Text style={styles.sub} numberOfLines={1}>{sub}</Text>
            </View>
            <Swap id={act ? "act" : phase} from={act ? 1 : 0.5}>
              {act ? (
                <View style={styles.need}>
                  <Text style={styles.needText}>{t.actionRequired}</Text>
                  <Animated.View pointerEvents="none" entering={UNCOVER} style={styles.cover} />
                </View>
              ) : <Chip tone={TONE[phase]}>{t.chip[phase]}</Chip>}
            </Swap>
          </View>

          <View style={styles.mid}>
            <View>
              <Swap id={phase} from={0.94}><Text style={styles.label}>{t.label[phase]}</Text></Swap>
              {amount !== "" && <Swap id={amount} from={0.94}><Text style={styles.big} maxFontSizeMultiplier={1.4}>{amount}</Text></Swap>}
            </View>
            {side && (
              <Swap id={side.value + side.caption} from={0.94} style={styles.side}>
                <Text style={styles.sideValue}>{side.value}</Text>
                <Text style={styles.sideCaption}>{side.caption}</Text>
              </Swap>
            )}
          </View>

          {/* Once agreed, spending takes the slabs' place. */}
          {slabs.length > 0 && (
            <Swap id={spending ? "spent" : "slabs"} from={0.94}>
              {spending ? (
                <View style={styles.track} accessible accessibilityRole="progressbar" accessibilityLabel={b.card.spentSoFar}
                  accessibilityValue={{ min: 0, max: 100, now: Math.round(share * 100) }}>
                  {/* absolute and childless, so its width is cheap to animate */}
                  <Animated.View style={[styles.fill, { width: `${share * 100}%`,
                    transitionProperty: "width", transitionDuration: 700, transitionTimingFunction: EASE_OUT }]} />
                </View>
              ) : <BudgetSlabs states={slabs} agreed={agreed} height={12} label={b.slabsLabel(agreed, slabs.length)} />}
            </Swap>
          )}

          <Animated.View layout={GROW} style={[styles.foot, act && styles.footAct, {
            transitionProperty: ["backgroundColor", "borderTopColor"], transitionDuration: 250, transitionTimingFunction: EASE_OUT,
          }]}>
            <Faces owner={owner} contractor={contractor} colours={colours} met={spending} />
            <Swap id={foot} from={0.94} style={styles.what}>
              <Text style={[styles.footText, act && styles.footTextAct]}>{foot}</Text>
            </Swap>
            <Animated.View aria-hidden style={[styles.go, act && styles.goAct, {
              transitionProperty: "backgroundColor", transitionDuration: 250, transitionTimingFunction: EASE_OUT,
            }]}>
              <ChevronRight size={18} color={act ? color.white : color.cement} />
            </Animated.View>
          </Animated.View>
        </Pulse>
      </Press>
    </LayoutAnimationConfig>
  );
}

// The two people agreeing the budget: apart while it's open, side by side with a tick once both agree.
function Faces({ owner, contractor, colours, met }: {
  owner: string; contractor: string | null; colours: { owner: string | null; contractor: string | null }; met: boolean;
}) {
  const slide = (x: number) => ({ transform: [{ translateX: met ? x : 0 }],
    transitionProperty: "transform" as const, transitionDuration: 420, transitionTimingFunction: EASE_OUT });
  return (
    <View style={styles.faces} aria-hidden>
      <Animated.View style={[styles.left, slide(7)]}><Avatar name={owner} colour={colours.owner} size={26} /></Animated.View>
      <Animated.View style={[styles.right, slide(-7)]}>
        {contractor ? <Avatar name={contractor} colour={colours.contractor} size={26} /> : <View style={styles.empty} />}
      </Animated.View>
      <Animated.View style={[styles.tick, { opacity: met ? 1 : 0, transform: [{ scale: met ? 1 : 0.5 }],
        transitionProperty: ["opacity", "transform"], transitionDuration: 200, transitionDelay: met ? 180 : 0, transitionTimingFunction: EASE_OUT }]}>
        <Check size={11} color={color.white} strokeWidth={3} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { paddingTop: 16, paddingHorizontal: 16, gap: 14, overflow: "hidden" },
  top: { flexDirection: "row", alignItems: "center", gap: 12 },
  icon: { width: 44, height: 44, borderRadius: 14, backgroundColor: color.blockEmpty, alignItems: "center", justifyContent: "center" },
  titles: { flex: 1, minWidth: 0 },
  title: { fontSize: 16, fontWeight: "700", color: color.ink },
  sub: { fontSize: 13, color: color.cement, marginTop: 1 },
  // white on the darker orange is 5.4:1; white on the brand orange would fail 4.5:1
  need: { minHeight: 28, paddingHorizontal: 11, borderRadius: 14, backgroundColor: color.waiting, justifyContent: "center", overflow: "hidden" },
  needText: { fontSize: 12, fontWeight: "800", color: color.white },
  cover: { ...StyleSheet.absoluteFill, backgroundColor: color.white, transform: [{ translateX: 400 }] },
  mid: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 10, flexWrap: "wrap" },
  label: { fontSize: 13, fontWeight: "600", color: color.cement },
  big: { fontSize: 34, fontWeight: "800", color: color.ink, letterSpacing: -0.8, fontVariant: ["tabular-nums"], marginTop: 2 },
  side: { alignItems: "flex-end", paddingBottom: 6 },
  sideValue: { fontSize: 14, fontWeight: "700", color: color.ink, fontVariant: ["tabular-nums"] },
  sideCaption: { fontSize: 13, color: color.cement },
  track: { height: 12, borderRadius: 6, backgroundColor: color.blockEmpty, overflow: "hidden" },
  fill: { position: "absolute", left: 0, top: 0, bottom: 0, borderRadius: 6, backgroundColor: color.purple },
  foot: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60, marginHorizontal: -16, paddingHorizontal: 16, paddingVertical: 10,
    borderTopWidth: 1, borderTopColor: color.line, backgroundColor: "transparent" },
  footAct: { backgroundColor: color.waitingBg, borderTopColor: color.waitingBg },
  what: { flex: 1, minWidth: 0 },
  footText: { fontSize: 14, lineHeight: 20, color: color.cement },
  footTextAct: { color: color.waiting, fontWeight: "600" },
  go: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  goAct: { backgroundColor: color.waiting },
  faces: { width: 48, height: 30 },
  left: { position: "absolute", left: 0, top: 2 },
  right: { position: "absolute", right: 0, top: 2 },
  empty: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderStyle: "dashed", borderColor: color.joint, backgroundColor: color.white },
  tick: { position: "absolute", left: 15, top: 6, width: 18, height: 18, borderRadius: 9, backgroundColor: color.approved,
    alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: color.white },
});
