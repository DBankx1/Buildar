import { ChevronLeft } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Press } from "@/components/motion";
import { dash as t } from "@/strings";
import { color } from "@/theme";

// Back arrow over the photo; once the photo scrolls away a frosted bar with the name fades in behind it.
export function ProjectTopBar({ name, scrollY, solidAt, onBack }: {
  name: string; scrollY: SharedValue<number>; solidAt: number; onBack: () => void;
}) {
  const insets = useSafeAreaInsets();
  const solid = useAnimatedStyle(() => ({ opacity: interpolate(scrollY.get(), [solidAt - 60, solidAt], [0, 1], "clamp") }));
  const title = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [solidAt - 30, solidAt], [0, 1], "clamp"),
    transform: [{ translateY: interpolate(scrollY.get(), [solidAt - 30, solidAt], [6, 0], "clamp") }],
  }));

  return (
    <View style={[styles.bar, { paddingTop: insets.top + 6 }]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.glass, solid]} />
      <Press onPress={onBack} accessibilityRole="button" accessibilityLabel={t.back} style={styles.round}>
        <ChevronLeft size={24} color={color.white} aria-hidden />
      </Press>
      <Animated.Text style={[styles.name, title]} numberOfLines={1} importantForAccessibility="no" aria-hidden>{name}</Animated.Text>
      <View style={styles.spacer} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: "absolute", top: 0, left: 0, right: 0, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingBottom: 8 },
  glass: { backgroundColor: color.bar, borderBottomWidth: 1, borderBottomColor: color.line },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: color.onPhoto },
  name: { flex: 1, fontSize: 17, fontWeight: "700", color: color.ink },
  spacer: { width: 48 },
});
