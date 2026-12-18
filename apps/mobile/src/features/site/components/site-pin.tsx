import { Check } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming, type SharedValue,
} from "react-native-reanimated";
import Svg, { Defs, Ellipse, Path, RadialGradient, Stop } from "react-native-svg";
import { Crossfade, EASE_OUT_FN } from "@/shared/components/motion";
import { color } from "@/theme";

const LIFT = 18; // dp the pin rises while the map is held

/** The pin's motion, shared by the map's drag and the screen's "Use my location" and save.
 * `lift` runs from -0.15 (squashed as it lands) through 0 (standing) to 1 (held up). `ping` 0 → 1 plays one ring. */
export function usePinMotion() {
  const lift = useSharedValue(0);
  const ping = useSharedValue(0);
  const ring = () => {
    "worklet";
    ping.set(withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration: 600, easing: EASE_OUT_FN })));
  };
  const raise = () => {
    "worklet";
    lift.set(withTiming(1, { duration: 180, easing: EASE_OUT_FN }));
  };
  const land = () => {
    "worklet";
    lift.set(withSequence(withTiming(-0.15, { duration: 140, easing: EASE_OUT_FN }), withSpring(0, { duration: 300, dampingRatio: 0.55 })));
    ring();
  };
  return { lift, ping, raise, land, ring };
}

// The orange pin, its tip on this view's origin: the parent places the origin on the spot.
// While held it rises and its shadow spreads, and a dot stays on the ground where it will land.
// On a drop it squashes and settles with an orange ring; once saved its dot crossfades to a tick (rule 3)
// and the ring is green (rule 1). Reduce motion keeps the shadow, dot and ring as opacity only.
export function SitePin({ lift, ping, saved }: { lift: SharedValue<number>; ping: SharedValue<number>; saved: boolean }) {
  const reduced = useReducedMotion();
  const body = useAnimatedStyle(() => {
    if (reduced) return { transform: [] };
    const l = lift.get();
    const up = Math.max(l, 0);
    const squash = Math.min(l, 0);
    return { transform: [{ translateY: -LIFT * up }, { scaleX: 1 - squash * 0.6 }, { scaleY: 1 + squash * 0.9 }, { scale: 1 + 0.04 * up }] };
  });
  const shadow = useAnimatedStyle(() => {
    const up = Math.max(lift.get(), 0);
    return { opacity: 1 - 0.45 * up, transform: [{ scale: reduced ? 1 : 1 + 0.5 * up }] };
  });
  const mark = useAnimatedStyle(() => ({ opacity: Math.max(lift.get(), 0) }));
  const ring = useAnimatedStyle(() => {
    const p = ping.get();
    return { opacity: p > 0 && p < 1 ? 0.9 * (1 - p) : 0, transform: [{ scale: reduced ? 1.4 : 0.3 + 1.7 * p }] };
  });

  return (
    <View style={styles.origin} pointerEvents="none" aria-hidden>
      {/* A soft ellipse drawn as a gradient: CSS blur is Android-only, so iOS would show a hard pill. */}
      <Animated.View style={[styles.shadow, shadow]}>
        <Svg width={28} height={10}>
          <Defs>
            <RadialGradient id="pinShadow" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0" stopColor={color.ink} stopOpacity={0.45} />
              <Stop offset="1" stopColor={color.ink} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={14} cy={5} rx={14} ry={5} fill="url(#pinShadow)" />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.ring, saved && styles.ringSaved, ring]} />
      <Animated.View style={[styles.mark, mark]} />
      <Animated.View style={[styles.pin, body]}>
        <Svg width={44} height={56} viewBox="0 0 44 56">
          <Path d="M22 54C22 54 4 36 4 21a18 18 0 0 1 36 0c0 15-18 33-18 33Z" fill={color.orange} stroke={color.white} strokeWidth={2.5} strokeLinejoin="round" />
        </Svg>
        <Crossfade active={saved ? "tick" : "dot"} style={styles.head} items={{
          dot: <View style={styles.dot} />,
          tick: <View style={styles.tick}><Check size={13} color={color.approved} strokeWidth={3} aria-hidden /></View>,
        }} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  origin: { position: "absolute", width: 0, height: 0 },
  shadow: { position: "absolute", left: -14, top: -5, width: 28, height: 10 },
  ring: { position: "absolute", left: -22, top: -22, width: 44, height: 44, borderRadius: 22, borderWidth: 2.5, borderColor: color.orange },
  ringSaved: { borderColor: color.approved, backgroundColor: color.approvedBg },
  mark: { position: "absolute", left: -5, top: -5, width: 10, height: 10, borderRadius: 5, backgroundColor: color.ink, borderWidth: 2, borderColor: color.white },
  pin: { position: "absolute", left: -22, top: -54, width: 44, height: 56, transformOrigin: "50% 100%" },
  head: { position: "absolute", left: 12, top: 11, width: 20, height: 20 },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: color.white },
  tick: { width: 20, height: 20, borderRadius: 10, backgroundColor: color.white, alignItems: "center", justifyContent: "center" },
});
