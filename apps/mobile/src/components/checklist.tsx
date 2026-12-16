import { Check, Minus, X } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { dash as t } from "@/strings";
import { card, color } from "@/theme";

type Result = "pass" | "fail" | "na" | null;

// The contractor's checklist for the stage: each line with its newest result as a word and an icon (UI7).
export function Checklist({ items }: { items: { label: string; result: Result }[] }) {
  return (
    <View style={[card, styles.list]} accessibilityLabel={t.checklist}>
      {items.map((item, i) => {
        const word = item.result ? t.check[item.result] : t.notChecked;
        return (
          <View key={i} style={[styles.row, i > 0 && styles.line]} accessible accessibilityLabel={`${item.label}: ${word}`}>
            <View style={[styles.mark, mark[item.result ?? "none"]]}>
              {item.result === "pass" && <Check size={15} color={color.approved} strokeWidth={2.6} aria-hidden />}
              {item.result === "fail" && <X size={15} color={color.problem} strokeWidth={2.6} aria-hidden />}
              {(item.result === "na" || !item.result) && <Minus size={15} color={color.cement} strokeWidth={2.6} aria-hidden />}
            </View>
            <Text style={styles.label}>{item.label}</Text>
            {item.result !== "pass" && <Text style={[styles.word, item.result === "fail" && styles.fail]}>{word}</Text>}
          </View>
        );
      })}
    </View>
  );
}

const mark = StyleSheet.create({
  pass: { backgroundColor: color.approvedBg },
  fail: { backgroundColor: color.problemBg },
  na: { backgroundColor: color.line },
  none: { backgroundColor: color.line },
});
const styles = StyleSheet.create({
  list: { marginHorizontal: 16, paddingHorizontal: 16, paddingVertical: 4, borderRadius: 22 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, paddingVertical: 8 },
  line: { borderTopWidth: 1, borderTopColor: color.line },
  mark: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  label: { flex: 1, fontSize: 15, color: color.ink },
  word: { fontSize: 12, fontWeight: "700", color: color.cement },
  fail: { color: color.problem },
});
