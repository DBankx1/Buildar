import { Lock } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { color, radius, type } from "@/theme";

// A detail that confirms who someone is, shown but not editable (DESIGN UI26). The lock says why it doesn't open.
export function LockedField({ label, value, lockedA11y }: { label: string; value: string; lockedA11y: string }) {
  return (
    <View style={styles.field} accessible accessibilityLabel={`${label}, ${value}, ${lockedA11y}`}>
      <Text style={styles.value} numberOfLines={2}>{value}</Text>
      <Lock size={18} color={color.onPurpleMuted} strokeWidth={2.2} aria-hidden />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { minHeight: 56, borderRadius: radius, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16,
    paddingVertical: 12, borderWidth: 1.5, borderColor: color.onPurpleBorder, borderStyle: "dashed" },
  value: { flex: 1, fontSize: type.input, fontWeight: "600", color: color.white, fontVariant: ["tabular-nums"] },
});
