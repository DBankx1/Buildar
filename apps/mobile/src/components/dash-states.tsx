import { RotateCw } from "lucide-react-native";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Press } from "@/components/motion";
import { color, radius, screen } from "@/theme";

// Loading and failed states for the dashboard screens, on the same ground.
export function DashLoading() {
  return (
    <View style={[screen, styles.center]} accessibilityRole="progressbar" accessibilityLabel="Loading">
      <ActivityIndicator color={color.purple} />
    </View>
  );
}

export function DashError({ message, retry, onRetry }: { message: string; retry: string; onRetry: () => void }) {
  return (
    <View style={[screen, styles.center, styles.pad]}>
      <Text style={styles.message} accessibilityRole="alert">{message}</Text>
      <Press onPress={onRetry} accessibilityRole="button" style={styles.button}>
        <RotateCw size={18} color={color.white} aria-hidden />
        <Text style={styles.buttonText}>{retry}</Text>
      </Press>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
  pad: { padding: 32, gap: 16 },
  message: { fontSize: 15, color: color.problem, textAlign: "center" },
  button: { minHeight: 48, borderRadius: radius, paddingHorizontal: 20, backgroundColor: color.purple, flexDirection: "row", gap: 8, alignItems: "center" },
  buttonText: { color: color.white, fontSize: 15, fontWeight: "700" },
});
