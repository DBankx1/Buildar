import { Bell } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { EASE_OUT, Press } from "@/shared/components/motion";
import { card, color } from "@/theme";

// The bell swings once from its top when pressed, the way a real one does, while the list opens.
const RING = {
  "0%": { transform: [{ rotate: "0deg" }] },
  "20%": { transform: [{ rotate: "-16deg" }] },
  "45%": { transform: [{ rotate: "12deg" }] },
  "70%": { transform: [{ rotate: "-6deg" }] },
  "100%": { transform: [{ rotate: "0deg" }] },
};

export function BellButton({ count, label, onPress }: { count: number; label: string; onPress: () => void }) {
  const reduced = useReducedMotion();
  const [rings, setRings] = useState(0);
  return (
    <Press
      onPress={() => { setRings((n) => n + 1); onPress(); }}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[card, styles.round]}
    >
      {/* A new key replays the swing on every press. */}
      <Animated.View key={rings} style={rings > 0 && !reduced && {
        transformOrigin: "top", animationName: RING, animationDuration: 480, animationTimingFunction: EASE_OUT,
      }}>
        <Bell size={22} color={color.ink} aria-hidden />
      </Animated.View>
      {count > 0 && (
        <View style={styles.badge} aria-hidden>
          <Text style={styles.badgeText} maxFontSizeMultiplier={1.2}>{count}</Text>
        </View>
      )}
    </Press>
  );
}

const styles = StyleSheet.create({
  round: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  badge: { position: "absolute", top: -2, right: -2, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5,
    backgroundColor: color.waiting, borderWidth: 2, borderColor: color.white, alignItems: "center", justifyContent: "center" },
  badgeText: { color: color.white, fontSize: 11, fontWeight: "800" },
});
