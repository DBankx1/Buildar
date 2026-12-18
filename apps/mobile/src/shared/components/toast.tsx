import { Check } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { EASE_OUT } from "@/shared/components/motion";
import { card, color } from "@/theme";

// A success line that wipes down into view through its own frame (UI19 rule 5). Give it a `key` per message.
export function Toast({ text, bottom }: { text: string; bottom: number }) {
  const reduced = useReducedMotion();
  return (
    <View style={[card, styles.frame, { bottom }]} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Animated.View style={[styles.row, !reduced && {
        animationName: { from: { transform: [{ translateY: "-110%" }] } }, animationDuration: 320, animationTimingFunction: EASE_OUT,
      }]}>
        <Check size={20} color={color.approved} strokeWidth={2.6} aria-hidden />
        <Text style={styles.text}>{text}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { position: "absolute", left: 16, right: 16, borderRadius: 18, overflow: "hidden", backgroundColor: color.approvedBg },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingVertical: 14, minHeight: 52 },
  text: { flex: 1, fontSize: 14, fontWeight: "600", color: color.approved },
});
