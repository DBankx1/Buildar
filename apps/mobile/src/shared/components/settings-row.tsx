import { ChevronRight, type LucideIcon } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { Press } from "@/shared/components/motion";
import { color } from "@/theme";

// One option in a settings list: icon, title, a line on what's inside, and a chevron (it opens a page).
export function SettingsRow({ Icon, title, detail, onPress, first = false }: {
  Icon: LucideIcon; title: string; detail: string; onPress: () => void; first?: boolean;
}) {
  return (
    <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={title} accessibilityHint={detail} style={[styles.row, !first && styles.line]}>
      <View style={styles.icon}><Icon size={20} color={color.purple} aria-hidden /></View>
      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
      <ChevronRight size={18} color={color.cement} aria-hidden />
    </Press>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 68, flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 10 },
  line: { borderTopWidth: 1, borderTopColor: color.line },
  icon: { width: 40, height: 40, borderRadius: 12, backgroundColor: color.pill, alignItems: "center", justifyContent: "center" },
  text: { flex: 1 },
  title: { fontSize: 16, fontWeight: "700", color: color.ink },
  detail: { fontSize: 13, color: color.cement, marginTop: 2 },
});
