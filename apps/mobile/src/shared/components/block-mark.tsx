import { StyleSheet, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { EASE_OUT } from "@/shared/components/motion";
import { color } from "@/theme";

// The Block b mark built from plain views (it is only rectangles), in units of the
// 160×216 logo grid (docs/logo/make_logos.py). `built` is how many of its three pieces
// are in place: 1 column, 2 block, 3 next floor. The newest piece is set down on mount;
// unbuilt pieces show as dashed outlines. Sign-up happens once, so it may carry a moment (UI19 rule 7).
const PIECES = {
  column: { left: 0, top: 0, width: 40, height: 80 },
  block: { left: 0, top: 80, width: 160, height: 136 },
  floor: { left: 112, top: 36, width: 48, height: 32 },
};

export function BlockMark({ built, height = 96 }: { built: 1 | 2 | 3; height?: number }) {
  const reduced = useReducedMotion();
  const k = height / 216;

  const box = (p: { left: number; top: number; width: number; height: number }) => ({
    position: "absolute" as const,
    left: p.left * k,
    top: p.top * k,
    width: p.width * k,
    height: p.height * k,
  });
  // The newest piece settles from slightly above, like a block being set down.
  const arriving = (n: number) =>
    n === built && !reduced
      ? {
          animationName: {
            from: { opacity: 0, transform: [{ translateY: -10 * k }] },
            to: { opacity: 1, transform: [{ translateY: 0 }] },
          },
          animationDuration: 420, animationDelay: 120, animationTimingFunction: EASE_OUT, animationFillMode: "backwards" as const,
        }
      : null;

  return (
    <View style={{ width: 160 * k, height }} accessible accessibilityRole="image" accessibilityLabel="Buildar">
      <Animated.View style={[box(PIECES.column), { backgroundColor: color.white }, arriving(1)]} />

      {built < 2 && <View style={[box(PIECES.block), styles.outline]} />}
      {built >= 2 && (
        <Animated.View style={[box(PIECES.block), { borderColor: color.white, borderWidth: 40 * k }, arriving(2)]} />
      )}

      {built < 3 && <View style={[box(PIECES.floor), styles.outline, { borderColor: color.outlineYellow }]} />}
      {built >= 3 && <Animated.View style={[box(PIECES.floor), { backgroundColor: color.yellow }, arriving(3)]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  outline: { borderWidth: 1.5, borderStyle: "dashed", borderColor: color.outline },
});
