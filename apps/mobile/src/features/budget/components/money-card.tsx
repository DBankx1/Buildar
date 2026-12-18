import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { budgetCourse, type StageMoney } from "@/features/budget/utils/budget-course";
import { Chip } from "@/shared/components/chip";
import { EASE_OUT, EASE_OUT_FN } from "@/shared/components/motion";
import { naira } from "@/shared/utils/naira";
import { dash as t } from "@/strings";
import { card, color } from "@/theme";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const RING = 56;
const STROKE = 6;
const ROUND = 2 * Math.PI * ((RING - STROKE) / 2);
const FILL_MS = 420;
const EDGE = 18 + 12; // the panel's corner radius, plus room for the notch's half-width
const STEP_MS = 35; // each block starts a little after the one before: the courses are laid left to right
const played = new Set<string>(); // projects whose card already played its opening this session (UI19 rule 7)

// The budget on Overview, drawn as a course of blocks: one per stage, as wide as its share of the budget,
// filled by what is spent. The current stage stands out and opens into a panel with its own ring.
// The first time a project's card shows in a session the blocks fill one after another and the ring sweeps round;
// after that it sits still and only real changes move it. Reduce motion: no movement.
export function MoneyCard({ projectId, stages, current, alert, pendingKobo }: {
  projectId: string;
  stages: StageMoney[];
  current: { id: string; name: string } | null;
  alert: boolean;
  pendingKobo: number;
}) {
  const reduced = useReducedMotion();
  const [intro] = useState(() => !reduced && !played.has(projectId));
  useEffect(() => { played.add(projectId); }, [projectId]);
  const [notch, setNotch] = useState<number | null>(null); // the current block's centre, measured once laid out
  const [width, setWidth] = useState(0); // the course's width, which is also the panel's

  const course = budgetCourse(stages, current?.id ?? null);
  const stage = current && stages.find((s) => s.id === current.id);
  const stageLeft = stage ? stage.budgetKobo - stage.spentKobo : 0;
  const stageLine = stage && (stageLeft >= 0 ? t.stageLeft(naira(stageLeft)) : t.stageOver(naira(-stageLeft)));
  const overall = course.leftKobo >= 0 ? t.left(naira(course.leftKobo)) : t.overBudget(naira(-course.leftKobo));
  const currentAt = course.blocks.findIndex((b) => b.current);

  return (
    <View style={[card, styles.card]} accessible accessibilityLabel={t.moneyA11y(naira(course.spentKobo), naira(course.totalKobo), overall,
      stage && current ? t.stageA11y(current.name, naira(stage.spentKobo), naira(stage.budgetKobo), stageLine ?? "") : "")}>
      <View style={styles.head}>
        <View style={styles.grow}>
          <Text style={styles.label}>{t.spent}</Text>
          <Text style={styles.big} maxFontSizeMultiplier={1.4}>{naira(course.spentKobo)} <Text style={styles.of}>{t.of(naira(course.totalKobo))}</Text></Text>
        </View>
        {alert ? <Chip tone="waiting">{t.budgetAlert}</Chip> : (
          <Text style={[styles.left, course.leftKobo < 0 && styles.over]}>{overall}</Text>
        )}
      </View>

      <View style={styles.course} aria-hidden onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {course.blocks.map((b, i) => (
          <View key={b.id} style={[styles.block, { flex: Math.max(b.share, 0.02) }, b.current && styles.blockNow]}
            onLayout={b.current ? (e) => setNotch(e.nativeEvent.layout.x + e.nativeEvent.layout.width / 2) : undefined}>
            {/* absolute and childless, so its width is cheap to animate */}
            <Animated.View style={[styles.fill, b.over && styles.fillOver, {
              width: `${b.filled * 100}%`,
              transitionProperty: "width", transitionDuration: reduced ? 0 : 400, transitionTimingFunction: EASE_OUT,
            }, intro && b.filled > 0 && {
              animationName: { from: { width: "0%" } }, animationDuration: FILL_MS, animationDelay: 120 + i * STEP_MS,
              animationTimingFunction: EASE_OUT, animationFillMode: "backwards",
            }]} />
          </View>
        ))}
      </View>

      {stage && current && (
        <View style={styles.panelWrap} aria-hidden>
          {/* Kept on the panel's straight edge, clear of its rounded corners, even under a thin first or last block. */}
          {notch !== null && width > 0 && <View style={[styles.notch, { left: Math.min(Math.max(notch, EDGE), width - EDGE) - 7 }]} />}
          <View style={styles.panel}>
            <StageRing filled={stage.budgetKobo ? stage.spentKobo / stage.budgetKobo : 0} delay={intro ? 120 + currentAt * STEP_MS + FILL_MS / 2 : null} />
            <View style={styles.grow}>
              <Text style={styles.stageName} numberOfLines={2}>{current.name}</Text>
              <Text style={styles.stageFigures}>{`${naira(stage.spentKobo)} ${t.of(naira(stage.budgetKobo))}`}</Text>
              <Text style={[styles.stageLeft, stageLeft < 0 && styles.over]}>{stageLine}</Text>
            </View>
          </View>
        </View>
      )}

      {pendingKobo > 0 && <Text style={styles.pending}>{t.paymentWaiting(naira(pendingKobo))}</Text>}
    </View>
  );
}

// How much of the current stage's budget is spent. `delay`: sweep round from empty after it (the card's opening); null: show at once.
function StageRing({ filled, delay }: { filled: number; delay: number | null }) {
  const reduced = useReducedMotion();
  const shown = Math.min(1, filled);
  const sweep = useSharedValue(delay === null ? shown : 0);
  useEffect(() => {
    const to = withTiming(shown, { duration: reduced ? 0 : 600, easing: EASE_OUT_FN });
    sweep.set(delay ? withDelay(delay, to) : to);
  }, [shown, delay, reduced, sweep]);
  const arc = useAnimatedProps(() => ({ strokeDashoffset: ROUND * (1 - sweep.get()) }));
  const over = filled > 1;
  return (
    <View style={styles.ring}>
      <Svg width={RING} height={RING} style={styles.turn}>
        <Circle cx={RING / 2} cy={RING / 2} r={(RING - STROKE) / 2} stroke={color.blockEmpty} strokeWidth={STROKE} fill="none" />
        <AnimatedCircle cx={RING / 2} cy={RING / 2} r={(RING - STROKE) / 2} stroke={over ? color.problem : color.purple} strokeWidth={STROKE}
          fill="none" strokeLinecap="round" strokeDasharray={`${ROUND} ${ROUND}`} animatedProps={arc} />
      </Svg>
      <Text style={[styles.ringText, over && styles.over]} maxFontSizeMultiplier={1.2}>{Math.round(filled * 100)}%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 18, gap: 14 },
  head: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 10, flexWrap: "wrap" },
  grow: { flex: 1, minWidth: 0 },
  label: { fontSize: 13, fontWeight: "600", color: color.cement },
  big: { fontSize: 28, fontWeight: "800", color: color.ink, letterSpacing: -0.6, fontVariant: ["tabular-nums"], marginTop: 2 },
  of: { fontSize: 15, fontWeight: "500", color: color.cement, letterSpacing: 0 },
  left: { fontSize: 14, fontWeight: "700", color: color.purple, paddingBottom: 6, fontVariant: ["tabular-nums"] },
  over: { color: color.problem },
  course: { flexDirection: "row", gap: 3, height: 22, alignItems: "flex-end" },
  block: { minWidth: 5, height: 16, borderRadius: 3, backgroundColor: color.blockEmpty, overflow: "hidden" },
  // The current stage is laid a course higher, with an ink edge, so the eye finds it first.
  blockNow: { height: 22, borderWidth: 1.5, borderColor: color.ink },
  fill: { position: "absolute", left: 0, top: 0, bottom: 0, backgroundColor: color.purple },
  fillOver: { backgroundColor: color.problem },
  panelWrap: { marginTop: -4 },
  notch: { position: "absolute", top: 0, width: 14, height: 14, borderRadius: 2, backgroundColor: color.concrete, transform: [{ rotate: "45deg" }] },
  panel: { marginTop: 7, flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 18, padding: 12, backgroundColor: color.concrete },
  ring: { width: RING, height: RING, alignItems: "center", justifyContent: "center" },
  turn: { position: "absolute", transform: [{ rotate: "-90deg" }] }, // the sweep starts at twelve o'clock
  ringText: { fontSize: 13, fontWeight: "800", color: color.ink, fontVariant: ["tabular-nums"] },
  stageName: { fontSize: 15, fontWeight: "700", color: color.ink },
  stageFigures: { fontSize: 14, color: color.ink, marginTop: 2, fontVariant: ["tabular-nums"] },
  stageLeft: { fontSize: 13, color: color.cement, marginTop: 1, fontVariant: ["tabular-nums"] },
  pending: { fontSize: 13, lineHeight: 19, color: color.waiting },
});
