import { Check, Info, TriangleAlert } from "lucide-react-native";
import { StyleSheet, Text, TextInput, View } from "react-native";
import Animated from "react-native-reanimated";
import { GROW, Reveal } from "@/components/motion";
import { naira } from "@/lib/progress";
import { koboFrom, nairaDigits } from "@/lib/setup";
import { projectSetup as t } from "@/strings";
import { card, color, radius } from "@/theme";

// The budget: one total, and the same card grows to hold its split by stage (UI19 rules 2 and 5).
// Typing is used constantly, so the fields themselves never animate (rule 7).
export function BudgetSplit({ stages, totalKobo, linesKobo, onTotal, onLine }: {
  stages: string[];
  totalKobo: number;
  linesKobo: number[];
  onTotal: (kobo: number) => void;
  onLine: (index: number, kobo: number) => void;
}) {
  const left = totalKobo - linesKobo.reduce((a, b) => a + b, 0);
  return (
    <Animated.View layout={GROW} style={[card, styles.card]}>
      <Text style={styles.label} nativeID="total">{t.totalLabel}</Text>
      <View style={styles.total}>
        <Text style={styles.currency} aria-hidden>₦</Text>
        <TextInput
          value={totalKobo ? nairaDigits(totalKobo) : ""}
          onChangeText={(v) => onTotal(koboFrom(v))}
          inputMode="numeric"
          placeholder="0"
          placeholderTextColor={color.cement}
          accessibilityLabelledBy="total"
          accessibilityLabel={t.totalLabel}
          style={styles.totalInput}
        />
      </View>
      <View style={styles.note}>
        <Info size={15} color={color.cement} aria-hidden />
        <Text style={styles.noteText}>{t.splitNote}</Text>
      </View>
      {totalKobo > 0 && (
        <Reveal ground={color.white}>
          <Text style={[styles.label, styles.splitTitle]} accessibilityRole="header">{t.splitTitle}</Text>
          {stages.map((name, i) => (
            <View key={i} style={styles.line}>
              <Text style={styles.stage}>{name}</Text>
              <Text style={styles.share}>{Math.round((linesKobo[i] / totalKobo) * 100)}%</Text>
              <TextInput
                value={nairaDigits(linesKobo[i])}
                onChangeText={(v) => onLine(i, koboFrom(v))}
                      inputMode="numeric"
                accessibilityLabel={t.lineLabel(name)}
                selectTextOnFocus
                style={styles.lineInput}
              />
            </View>
          ))}
          <View style={styles.sum} accessibilityLiveRegion="polite">
            {left === 0 ? <Check size={16} color={color.approved} strokeWidth={2.6} aria-hidden /> : <TriangleAlert size={16} color={color.waiting} aria-hidden />}
            <Text style={[styles.sumText, { color: left === 0 ? color.approved : color.waiting }]}>
              {left === 0 ? t.addsUp(`₦${nairaDigits(totalKobo)}`) : left > 0 ? t.notPlaced(naira(left)) : t.over(naira(-left))}
            </Text>
          </View>
        </Reveal>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 18, gap: 10 },
  label: { fontSize: 13, fontWeight: "700", color: color.cement },
  total: { minHeight: 60, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14,
    borderRadius: radius + 2, borderWidth: 1.5, borderColor: color.joint, backgroundColor: color.white },
  currency: { fontSize: 24, fontWeight: "700", color: color.cement },
  totalInput: { flex: 1, minWidth: 0, alignSelf: "stretch", fontSize: 26, fontWeight: "700", color: color.ink, fontVariant: ["tabular-nums"], outlineColor: "transparent" },
  note: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  noteText: { flex: 1, fontSize: 13, lineHeight: 19, color: color.cement },
  splitTitle: { marginTop: 8, marginBottom: 2 },
  line: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 52, borderTopWidth: 1, borderTopColor: color.line },
  stage: { flex: 1, fontSize: 15, color: color.ink },
  share: { width: 36, textAlign: "right", fontSize: 12, color: color.cement, fontVariant: ["tabular-nums"] },
  lineInput: { width: 132, minHeight: 44, borderRadius: 10, backgroundColor: color.pill, paddingHorizontal: 10, textAlign: "right",
    fontSize: 15, fontWeight: "700", color: color.ink, fontVariant: ["tabular-nums"] },
  sum: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 32, marginTop: 6 },
  sumText: { fontSize: 14, fontWeight: "700" },
});
