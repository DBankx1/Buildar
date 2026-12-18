import type { LucideIcon } from "lucide-react-native";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { Crossfade, EASE_OUT, Press } from "@/shared/components/motion";
import { color } from "@/theme";

// The main action on the light ground: purple, full width, near the thumb (UI19 rule 8).
// The label crossfades into a spinner while its action runs (rule 3).
export function SolidButton({ label, onPress, Icon, busy = false, disabled = false }: {
  label: string; onPress: () => void; Icon?: LucideIcon; busy?: boolean; disabled?: boolean;
}) {
  const off = busy || disabled;
  const ink = disabled && !busy ? color.cement : color.white;
  return (
    <Press
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy }}
      style={[styles.button, {
        backgroundColor: disabled && !busy ? color.line : color.purple,
        transitionProperty: "backgroundColor", transitionDuration: 180, transitionTimingFunction: EASE_OUT,
      }]}
    >
      <Crossfade active={busy ? "busy" : "label"} style={styles.fill} items={{
        label: (
          <View style={styles.row}>
            {Icon && <Icon size={20} color={ink} aria-hidden />}
            <Animated.Text style={[styles.text, { color: ink }]} numberOfLines={2}>{label}</Animated.Text>
          </View>
        ),
        busy: <ActivityIndicator color={color.white} />,
      }} />
    </Press>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 52, borderRadius: 16 },
  fill: { minHeight: 52 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16 },
  text: { fontSize: 16, fontWeight: "700", textAlign: "center" },
});
