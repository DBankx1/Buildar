import { StyleSheet, Text, View } from "react-native";
import { card, color } from "@/theme";

// Facts to read, not options to tap: a title and a short paragraph each, in one card.
export function InfoList({ rows }: { rows: readonly { title: string; body: string }[] }) {
  return (
    <View style={[card, styles.card]}>
      {rows.map((r, i) => (
        <View key={r.title} style={[styles.row, i > 0 && styles.line]}>
          <Text style={styles.title} accessibilityRole="header">{r.title}</Text>
          <Text style={styles.body}>{r.body}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: 18 },
  row: { paddingVertical: 16, gap: 4 },
  line: { borderTopWidth: 1, borderTopColor: color.line },
  title: { fontSize: 16, fontWeight: "700", color: color.ink },
  body: { fontSize: 15, lineHeight: 22, color: color.cement },
});
