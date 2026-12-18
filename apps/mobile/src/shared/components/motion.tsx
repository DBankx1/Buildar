import { useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  cubicBezier, Easing, FadeIn, FadeOut, Keyframe, LinearTransition, ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue,
  withSequence, withTiming,
} from "react-native-reanimated";
import { color } from "@/theme";

// Shared motion for DESIGN UI19. Reuse these before writing new motion.
export const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1); // CSS transitions and keyframes
export const EASE_OUT_FN = Easing.bezier(0.23, 1, 0.32, 1); // withTiming and layout transitions
// Rule 2: a card that opens in place grows to its new size, and the cards below move with it.
export const GROW = LinearTransition.duration(260).easing(EASE_OUT_FN);

// A rare hand-over between two states of a screen: the new cards rise into place, one after another.
// Pass `on` only for the moment of the change, so opening the screen never plays it. Reduce motion keeps the fade.
const RISE = { from: { opacity: 0, transform: [{ translateY: 16 }, { scale: 0.98 }] }, to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] } };
const FADE = { from: { opacity: 0 }, to: { opacity: 1 } };
export function useArrive(on: boolean) {
  const reduced = useReducedMotion();
  return (order: number) => on ? {
    animationName: reduced ? FADE : RISE, animationDuration: reduced ? 200 : 320, animationDelay: reduced ? 0 : 80 + order * 60,
    animationTimingFunction: EASE_OUT, animationFillMode: "backwards" as const,
  } : undefined;
}

// Press feedback (rule 7: pressed tens of times a day, so 120 ms and scale 0.97 only).
type AnimatedStyle = ComponentProps<typeof Animated.View>["style"];

export function Press({ style, children, disabled, ...props }: Omit<PressableProps, "style" | "children"> & {
  style?: AnimatedStyle; children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const [down, setDown] = useState(false);
  return (
    <Pressable
      {...props}
      disabled={disabled}
      pressRetentionOffset={16}
      onPressIn={(e) => { setDown(true); props.onPressIn?.(e); }}
      onPressOut={(e) => { setDown(false); props.onPressOut?.(e); }}
    >
      <Animated.View style={[style, {
        transform: [{ scale: down && !disabled && !reduced ? 0.97 : 1 }],
        transitionProperty: "transform", transitionDuration: 120, transitionTimingFunction: EASE_OUT,
      }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

// Rule 3: swap icons or labels by crossfading with scale and blur. `style` must give the box its size.
export function Crossfade({ active, items, style, from = 0.5 }: {
  active: string; items: Record<string, ReactNode>; style?: StyleProp<ViewStyle>; from?: number;
}) {
  const reduced = useReducedMotion();
  return (
    <View style={style}>
      {Object.entries(items).map(([key, node]) => {
        const on = key === active;
        return (
          <Animated.View
            key={key}
            pointerEvents={on ? "auto" : "none"}
            aria-hidden={!on} // the item not shown is hidden from screen readers on every platform
            style={[StyleSheet.absoluteFill, styles.center, {
              opacity: on ? 1 : 0,
              transform: [{ scale: on || reduced ? 1 : from }],
              filter: [{ blur: on || reduced ? 0 : 4 }],
              transitionProperty: ["opacity", "transform", "filter"], transitionDuration: 200, transitionTimingFunction: EASE_OUT,
            }]}
          >
            {node}
          </Animated.View>
        );
      })}
    </View>
  );
}

// Rule 3 for content whose size changes (a chip, an amount, a sentence): when `id` changes, the old one leaves
// to scale `from` and opacity 0 while the new one arrives the reverse way. Wrap the screen part in
// <LayoutAnimationConfig skipEntering skipExiting> so opening it or switching tabs never plays this (rule 7).
// Reduce motion keeps the fade.
const FADE_IN = FadeIn.duration(200).reduceMotion(ReduceMotion.Never);
const FADE_OUT = FadeOut.duration(200).reduceMotion(ReduceMotion.Never);
export function Swap({ id, from = 0.5, style, children }: { id: string; from?: number; style?: AnimatedStyle; children: ReactNode }) {
  const reduced = useReducedMotion();
  const [enter, exit] = useMemo(() => reduced ? [FADE_IN, FADE_OUT] : [
    new Keyframe({ 0: { opacity: 0, transform: [{ scale: from }] }, 100: { opacity: 1, transform: [{ scale: 1 }], easing: EASE_OUT_FN } }).duration(200),
    new Keyframe({ 0: { opacity: 1, transform: [{ scale: 1 }] }, 100: { opacity: 0, transform: [{ scale: from }], easing: EASE_OUT_FN } }).duration(200),
  ], [reduced, from]);
  return <Animated.View key={id} style={style} entering={enter} exiting={exit}>{children}</Animated.View>;
}

// Rule 1: pulse once when `when` turns truthy after mount. With reduce motion only the tint shows.
export function Pulse({ when, children, style }: { when: unknown; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const tint = useSharedValue(0);
  const mounted = useRef(false);

  useEffect(() => {
    if (!mounted.current) { mounted.current = true; return; }
    if (!when) return;
    if (!reduced) scale.set(withSequence(withTiming(1.03, { duration: 120, easing: EASE_OUT_FN }), withTiming(1, { duration: 240, easing: EASE_OUT_FN })));
    tint.set(withSequence(withTiming(1, { duration: 120 }), withTiming(0, { duration: 600, easing: EASE_OUT_FN })));
  }, [when, reduced, scale, tint]);

  const grow = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const glow = useAnimatedStyle(() => ({ opacity: tint.get() }));
  return (
    <Animated.View style={[style, grow]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.tint, glow]} />
      {children}
    </Animated.View>
  );
}

// Rule 5: reveal by wiping a cover of the ground colour off the content, top to bottom, on mount.
// Give it a `key` to play again when the content changes. The cover goes once wiped, so content that grows later shows whole.
const WIPE = 280;
export function Reveal({ children, ground = color.purple, style }: { children: ReactNode; ground?: string; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  const [wiped, setWiped] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setWiped(true), WIPE + 40);
    return () => clearTimeout(id);
  }, []);
  return (
    <View style={[style, styles.clip]}>
      {children}
      {!reduced && !wiped && (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, {
          backgroundColor: ground,
          animationName: { from: { transform: [{ translateY: "0%" }] }, to: { transform: [{ translateY: "101%" }] } },
          animationDuration: WIPE, animationTimingFunction: EASE_OUT, animationFillMode: "forwards",
        }]} />
      )}
    </View>
  );
}

// Rule 6: while `dim` is on, this part steps back so the task in focus stands out.
export function Dim({ dim, children }: { dim: boolean; children: ReactNode }) {
  return (
    <Animated.View aria-hidden={dim} style={{ opacity: dim ? 0.35 : 1, transitionProperty: "opacity", transitionDuration: 200, transitionTimingFunction: EASE_OUT }}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
  tint: { backgroundColor: color.approvedBg },
  clip: { overflow: "hidden" },
});
