import * as Haptics from "expo-haptics";
import { CircleAlert } from "lucide-react-native";
import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { EASE_OUT } from "@/shared/components/motion";
import { color } from "@/theme";

// The error under a field, in plain words. It rises from behind its own clipping edge (UI19 rule 5, so it works
// on any ground), then nudges side to side once, the way a wrong answer is shaken off, with an error haptic.
// Each new message plays again. Reduce motion: a short fade, no movement.
const ENTER = {
  "0%": { transform: [{ translateY: "100%" }, { translateX: 0 }] },
  "45%": { transform: [{ translateY: "0%" }, { translateX: -4 }] },
  "65%": { transform: [{ translateY: "0%" }, { translateX: 4 }] },
  "85%": { transform: [{ translateY: "0%" }, { translateX: -2 }] },
  "100%": { transform: [{ translateY: "0%" }, { translateX: 0 }] },
};
const FADE = { from: { opacity: 0 }, to: { opacity: 1 } };
const INK = { light: color.problem, dark: color.onPurpleError };

/** Nothing when `text` is null. `tone` "dark" is for purple and the dark viewer. */
export function FieldError({ text, tone = "light", center = false }: { text: string | null; tone?: keyof typeof INK; center?: boolean }) {
  const reduced = useReducedMotion();
  useEffect(() => {
    if (text) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {}); // no haptics on this phone: the words still show
  }, [text]);
  if (!text) return null;
  return (
    <View style={styles.clip}>
      <Animated.View key={text} style={[styles.row, center && styles.center, {
        animationName: reduced ? FADE : ENTER, animationDuration: reduced ? 200 : 300, animationTimingFunction: EASE_OUT,
      }]}>
        <CircleAlert size={16} color={INK[tone]} style={styles.icon} aria-hidden />
        <Text style={[styles.text, { color: INK[tone] }, center && styles.centerText]} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {text}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: "hidden" },
  row: { flexDirection: "row", gap: 6, alignItems: "flex-start" },
  center: { justifyContent: "center" },
  icon: { marginTop: 2 },
  text: { flexShrink: 1, fontSize: 14, lineHeight: 20 },
  centerText: { textAlign: "center" },
});
