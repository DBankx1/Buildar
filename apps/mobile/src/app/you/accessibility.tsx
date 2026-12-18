import { Settings, Type, Wind } from "lucide-react-native";
import { Linking, Platform, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { Press } from "@/shared/components/motion";
import { SubPage } from "@/shared/components/sub-page";
import { you as t } from "@/strings";
import { card, color, radius } from "@/theme";


// Accessibility: Buildar follows the phone's own settings, so this shows what they are set to now
// and opens the place to change them, rather than keeping a second copy that could disagree.
export default function AccessibilityPage() {
  const { fontScale } = useWindowDimensions();
  const reduced = useReducedMotion();
  const rows = [
    { Icon: Type, title: t.textSize, value: t.textSizeValue(Math.round(fontScale * 100)) },
    { Icon: Wind, title: t.motion, value: reduced ? t.motionOn : t.motionOff },
  ];
  return (
    <SubPage backTo="/you" title={t.accessibility} intro={t.a11yIntro}>
      <View style={[card, styles.card]}>
        {rows.map(({ Icon, title, value }, i) => (
          <View key={title} style={[styles.row, i > 0 && styles.line]} accessible accessibilityLabel={`${title}: ${value}`}>
            <View style={styles.icon}><Icon size={20} color={color.purple} aria-hidden /></View>
            <View style={styles.grow}>
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.value}>{value}</Text>
            </View>
          </View>
        ))}
      </View>
      {Platform.OS !== "web" && (
        <Press onPress={() => Linking.openSettings()} accessibilityRole="button" style={styles.button}>
          <Settings size={20} color={color.white} aria-hidden />
          <Text style={styles.buttonText}>{t.openSettings}</Text>
        </Press>
      )}
    </SubPage>
  );
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 72, paddingVertical: 12 },
  line: { borderTopWidth: 1, borderTopColor: color.line },
  icon: { width: 40, height: 40, borderRadius: 12, backgroundColor: color.pill, alignItems: "center", justifyContent: "center" },
  grow: { flex: 1 },
  title: { fontSize: 16, fontWeight: "700", color: color.ink },
  value: { fontSize: 14, lineHeight: 20, color: color.cement, marginTop: 2 },
  button: { minHeight: 52, borderRadius: radius, backgroundColor: color.purple, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center" },
  buttonText: { color: color.white, fontSize: 16, fontWeight: "700" },
});
