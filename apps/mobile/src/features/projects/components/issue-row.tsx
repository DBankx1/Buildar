import { TriangleAlert } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { card, color } from "@/theme";

// An open issue on the overview. Not pressable until the Issues tab exists.
export function IssueRow({ title, detail }: { title: string; detail: string }) {
  return (
    <View style={[card, styles.row]} accessible accessibilityLabel={`${title}. ${detail}`}>
      <View style={styles.icon}><TriangleAlert size={20} color={color.problem} aria-hidden /></View>
      <View style={styles.grow}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 20, minHeight: 64 },
  icon: { width: 40, height: 40, borderRadius: 12, backgroundColor: color.problemBg, alignItems: "center", justifyContent: "center" },
  grow: { flex: 1 },
  title: { fontSize: 15, fontWeight: "700", color: color.ink },
  detail: { fontSize: 13, color: color.cement, marginTop: 2 },
});
