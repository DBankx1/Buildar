import { Eye, Lock } from "lucide-react-native";
import { Pressable, StyleSheet } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { Crossfade, EASE_OUT } from "@/shared/components/motion";
import { color, shadowThumb } from "@/theme";

// Whether one person may see one paper. The thumb slides across and carries a padlock that
// crossfades into an eye (UI19 rule 3). Flipped a handful of times, so 220 ms and no bounce.
export function AccessSwitch({ on, label, disabled = false, onChange }: {
  on: boolean; label: string; disabled?: boolean; onChange: (on: boolean) => void;
}) {
  const reduced = useReducedMotion();
  return (
    <Pressable onPress={() => onChange(!on)} disabled={disabled} hitSlop={8} accessibilityRole="switch"
      accessibilityLabel={label} accessibilityState={{ checked: on, disabled }} style={styles.target}>
      <Animated.View style={[styles.track, disabled && styles.off, {
        backgroundColor: on ? color.purple : color.joint,
        transitionProperty: "backgroundColor", transitionDuration: 220, transitionTimingFunction: EASE_OUT,
      }]}>
        <Animated.View style={[styles.thumb, {
          transform: [{ translateX: on ? 24 : 0 }],
          transitionProperty: "transform", transitionDuration: reduced ? 0 : 220, transitionTimingFunction: EASE_OUT,
        }]}>
          <Crossfade active={on ? "on" : "off"} style={StyleSheet.absoluteFill} items={{
            off: <Lock size={13} color={color.cement} strokeWidth={2.4} aria-hidden />,
            on: <Eye size={13} color={color.purple} strokeWidth={2.4} aria-hidden />,
          }} />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: { minWidth: 58, minHeight: 48, justifyContent: "center" },
  track: { width: 58, height: 34, borderRadius: 17, padding: 3 },
  off: { opacity: 0.55 },
  thumb: { width: 28, height: 28, borderRadius: 14, backgroundColor: color.white, boxShadow: shadowThumb },
});
