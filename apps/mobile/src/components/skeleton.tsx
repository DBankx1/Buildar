import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { View, type DimensionValue, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  cancelAnimation, Easing, makeMutable, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue,
} from "react-native-reanimated";
import { dash } from "@/strings";
import { color } from "@/theme";

// The skeleton kit. Wrap a loading layout in <Skeleton>, build it from <Bone> and <TextBone>,
// and keep each component's skeleton beside it, on its own styles, so the two never drift apart.

type Tone = "light" | "purple";
const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);
const Ctx = createContext<{ pulse: SharedValue<number>; tone: Tone }>({ pulse: makeMutable(1), tone: "light" });

// One shared value drives every bone, so a whole screen breathes in step, on the UI thread.
// Reduce motion: the bones stay still.
export function Skeleton({ children, tone = "light", style }: { children: ReactNode; tone?: Tone; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (!reduced) pulse.set(withRepeat(withTiming(0.5, { duration: 800, easing: EASE_IN_OUT }), -1, true));
    return () => cancelAnimation(pulse);
  }, [reduced, pulse]);
  const value = useMemo(() => ({ pulse, tone }), [pulse, tone]);
  return (
    <View style={style} accessible accessibilityRole="progressbar" accessibilityLabel={dash.loading} accessibilityState={{ busy: true }}>
      <Ctx.Provider value={value}>{children}</Ctx.Provider>
    </View>
  );
}

// A block standing in for something not loaded yet: a photo, an icon, a button.
export function Bone({ w = "100%", h, r = 8, style }: { w?: DimensionValue; h: DimensionValue; r?: number; style?: StyleProp<ViewStyle> }) {
  const { pulse, tone } = useContext(Ctx);
  const breathe = useAnimatedStyle(() => ({ opacity: pulse.get() }));
  return <Animated.View style={[{ width: w, height: h, borderRadius: r, backgroundColor: tone === "purple" ? color.bonePurple : color.bone }, breathe, style]} />;
}

// Lines of text at a font size: each takes the line's full height, with a bar the height of the letters,
// so the layout doesn't jump when the words arrive. The last of several lines is shorter, as text is.
export function TextBone({ size, w = "100%", lines = 1 }: { size: number; w?: DimensionValue; lines?: number }) {
  const line = Math.round(size * 1.35);
  return Array.from({ length: lines }, (_, i) => (
    <View key={i} style={{ height: line, justifyContent: "center" }}>
      <Bone w={lines > 1 && i === lines - 1 ? "60%" : w} h={Math.round(size * 0.8)} r={size / 3} />
    </View>
  ));
}
