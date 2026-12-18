import { ChevronRight, Eye } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { Press } from "@/shared/components/motion";
import { dash as t } from "@/strings";
import { card, color, shadowOrange } from "@/theme";

// The owner's first question, "Do I need to do anything?", answered at the top of home (DESIGN UI12).
export function NeedsBanner({ count, detail, onPress }: { count: number; detail: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={`${t.needsTitle(count)}: ${detail}`} style={[card, styles.banner]}>
      <View style={styles.icon}><Eye size={22} color={color.white} aria-hidden /></View>
      <View style={styles.text}>
        <Text style={styles.title}>{t.needsTitle(count)}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
      <ChevronRight size={18} color={color.cement} aria-hidden />
    </Press>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 22, minHeight: 72 },
  icon: { width: 44, height: 44, borderRadius: 14, backgroundColor: color.orange, alignItems: "center", justifyContent: "center",
    boxShadow: shadowOrange },
  text: { flex: 1 },
  title: { fontSize: 16, fontWeight: "700", color: color.ink },
  detail: { fontSize: 13, color: color.cement, marginTop: 2 },
});
