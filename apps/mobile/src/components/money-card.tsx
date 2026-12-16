import { StyleSheet, Text, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { Chip } from "@/components/chip";
import { EASE_OUT } from "@/components/motion";
import { naira } from "@/lib/progress";
import { dash as t } from "@/strings";
import { card, color } from "@/theme";

// Spent against budget, the current stage's share, and a payment waiting on the contractor.
export function MoneyCard({ spentKobo, budgetKobo, alert, stage, pendingKobo }: {
  spentKobo: number;
  budgetKobo: number;
  alert: boolean;
  stage: { name: string; spentKobo: number; budgetKobo: number } | null;
  pendingKobo: number;
}) {
  const reduced = useReducedMotion();
  const share = Math.min(1, budgetKobo ? spentKobo / budgetKobo : 0);
  return (
    <View style={[card, styles.card]}>
      <View style={styles.row}>
        <Text style={styles.big}>{naira(spentKobo)} <Text style={styles.of}>{t.of(naira(budgetKobo))}</Text></Text>
        {alert && <Chip tone="waiting">{t.budgetAlert}</Chip>}
      </View>
      <View style={styles.track} accessible accessibilityRole="progressbar" accessibilityLabel={t.spentOf(naira(spentKobo), naira(budgetKobo))}>
        <Animated.View style={[styles.fill, { width: `${share * 100}%` }, !reduced && {
          // Fills once as the overview opens: an absolute, childless bar, so its width is cheap to animate.
          animationName: { from: { width: "0%" } }, animationDuration: 700, animationDelay: 150, animationTimingFunction: EASE_OUT, animationFillMode: "backwards",
        }]} />
      </View>
      {(stage || pendingKobo > 0) && (
        <View style={styles.pair}>
          {stage && (
            <View style={styles.mini}>
              <Text style={styles.miniLabel} numberOfLines={1}>{stage.name}</Text>
              <Text style={styles.miniValue}>{`${naira(stage.spentKobo)} ${t.of(naira(stage.budgetKobo))}`}</Text>
            </View>
          )}
          {pendingKobo > 0 && (
            <View style={styles.mini}>
              <Text style={styles.miniLabel}>{t.toConfirm}</Text>
              <Text style={styles.miniValue}>{t.payment(naira(pendingKobo))}</Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 18, gap: 12 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" },
  big: { fontSize: 26, fontWeight: "700", color: color.ink, letterSpacing: -0.5, fontVariant: ["tabular-nums"] },
  of: { fontSize: 14, fontWeight: "400", color: color.cement, letterSpacing: 0 },
  track: { height: 12, borderRadius: 6, backgroundColor: color.blockEmpty, overflow: "hidden" },
  fill: { position: "absolute", left: 0, top: 0, bottom: 0, borderRadius: 6, backgroundColor: color.purple },
  pair: { flexDirection: "row", gap: 10 },
  mini: { flex: 1, borderRadius: 16, padding: 12, backgroundColor: color.glass },
  miniLabel: { fontSize: 13, color: color.cement },
  miniValue: { fontSize: 15, fontWeight: "700", color: color.ink, marginTop: 2, fontVariant: ["tabular-nums"] },
});
