import { ArrowDown, ArrowUp, Check } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { BudgetSlabs } from "@/features/budget/components/budget-slabs";
import type { LineState } from "@/features/budget/utils/budget-rules";
import { Chip } from "@/shared/components/chip";
import { naira, nairaDigits } from "@/shared/utils/naira";
import { budget as t } from "@/strings";
import { card, color } from "@/theme";

// The whole budget at a glance: the total, one slab per stage coloured by whose move it is, and how far
// the latest amounts sit from the proposal. A slab changes colour in place when its stage moves (UI7: the
// legend says the same in words).
export function BudgetDeal({ agreedOn, totalKobo, states, other, proposedKobo, latestKobo }: {
  agreedOn: string | null; // when both agreed the whole budget
  totalKobo: number;
  states: LineState[];
  other: string;
  proposedKobo: number;
  latestKobo: number;
}) {
  const count = (s: LineState) => states.filter((x) => x === s).length;
  const agreed = count("agreed");
  const delta = latestKobo - proposedKobo;
  const legend = [
    { n: agreed, style: styles.agreed, text: t.legend.agreed(agreed) },
    { n: count("yours"), style: styles.yours, text: t.legend.yours(count("yours")) },
    { n: count("theirs"), style: styles.theirs, text: t.legend.theirs(other, count("theirs")) },
  ].filter((l) => l.n);

  return (
    <View style={[card, styles.card]}>
      <View style={styles.head}>
        <Text style={styles.label}>{agreedOn ? t.agreedBudget : t.onTable}</Text>
        {agreedOn
          ? <Chip tone="approved" icon={<Check size={14} color={color.approved} strokeWidth={2.6} aria-hidden />}>{t.agreedOn(agreedOn)}</Chip>
          : <Chip tone={agreed === states.length ? "approved" : "neutral"}>{t.agreedOf(agreed, states.length)}</Chip>}
      </View>
      <Text style={styles.total} accessibilityLiveRegion="polite">₦{nairaDigits(totalKobo)}</Text>

      <BudgetSlabs states={states} agreed={agreed} label={t.slabsLabel(agreed, states.length)} />
      <View style={styles.legend}>
        {legend.map((l) => (
          <View key={l.text} style={styles.key}>
            <View style={[styles.swatch, l.style]} />
            <Text style={styles.keyText}>{l.text}</Text>
          </View>
        ))}
      </View>

      {!agreedOn && (
        <View style={styles.compare}>
          <View style={styles.grow}>
            <Text style={styles.small}>{t.proposedTotal}</Text>
            <Text style={styles.figure}>{naira(proposedKobo)}</Text>
          </View>
          <View style={styles.grow}>
            <Text style={styles.small}>{t.latestTotal}</Text>
            <Text style={styles.figure}>{naira(latestKobo)}</Text>
          </View>
          <View style={styles.delta}>
            {delta > 0 ? <ArrowUp size={14} color={color.waiting} aria-hidden /> : delta < 0 ? <ArrowDown size={14} color={color.approved} aria-hidden /> : null}
            <Text style={[styles.deltaText, delta > 0 ? styles.up : delta < 0 ? styles.down : null]}>
              {delta > 0 ? t.more(naira(delta)) : delta < 0 ? t.less(naira(-delta)) : t.same}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 18, gap: 12 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  label: { fontSize: 13, fontWeight: "700", color: color.cement },
  total: { fontSize: 32, fontWeight: "800", color: color.ink, letterSpacing: -0.6, fontVariant: ["tabular-nums"] },
  agreed: { backgroundColor: color.approved, borderColor: color.approved },
  yours: { backgroundColor: color.orange, borderColor: color.orange },
  theirs: { backgroundColor: "transparent", borderColor: color.bone },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  key: { flexDirection: "row", alignItems: "center", gap: 6 },
  swatch: { width: 10, height: 10, borderRadius: 3, borderWidth: 1.5 },
  keyText: { fontSize: 13, color: color.cement },
  compare: { flexDirection: "row", alignItems: "flex-end", gap: 10, paddingTop: 12, borderTopWidth: 1, borderTopColor: color.line },
  grow: { flex: 1, gap: 2 },
  small: { fontSize: 12, color: color.cement },
  figure: { fontSize: 16, fontWeight: "700", color: color.ink, fontVariant: ["tabular-nums"] },
  delta: { flexDirection: "row", alignItems: "center", gap: 3, minHeight: 24 },
  deltaText: { fontSize: 13, fontWeight: "700", color: color.cement },
  up: { color: color.waiting },
  down: { color: color.approved },
});
