import { useEffect, useState } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from "react-native";
import { color } from "@/theme";

// The Block b mark built from plain views (it is only rectangles), in units of the
// 160×216 logo grid (docs/logo/make_logos.py). `built` is how many of its three pieces
// are in place: 1 column, 2 block, 3 next floor. The newest piece animates in on mount;
// unbuilt pieces show as dashed outlines.
const PIECES = {
  column: { left: 0, top: 0, width: 40, height: 80 },
  block: { left: 0, top: 80, width: 160, height: 136 },
  floor: { left: 112, top: 36, width: 48, height: 32 },
};

export function BlockMark({ built, height = 96 }: { built: 1 | 2 | 3; height?: number }) {
  const k = height / 216;
  const [grow] = useState(() => new Animated.Value(0));

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) =>
      Animated.timing(grow, {
        toValue: 1,
        duration: reduce ? 0 : 420,
        delay: reduce ? 0 : 120,
        easing: Easing.out(Easing.exp),
        useNativeDriver: true,
      }).start(),
    );
  }, [grow]);

  const box = (p: { left: number; top: number; width: number; height: number }) => ({
    position: "absolute" as const,
    left: p.left * k,
    top: p.top * k,
    width: p.width * k,
    height: p.height * k,
  });
  // The newest piece fades in while settling from slightly above, like a block being set down.
  const arriving = (n: number) =>
    n === built
      ? { opacity: grow, transform: [{ translateY: grow.interpolate({ inputRange: [0, 1], outputRange: [-10 * k, 0] }) }] }
      : null;

  return (
    <View style={{ width: 160 * k, height }} accessible accessibilityRole="image" accessibilityLabel="Buildar">
      <Animated.View style={[box(PIECES.column), { backgroundColor: color.white }, arriving(1)]} />

      {built < 2 && <View style={[box(PIECES.block), styles.outline]} />}
      {built >= 2 && (
        <Animated.View style={[box(PIECES.block), { borderColor: color.white, borderWidth: 40 * k }, arriving(2)]} />
      )}

      {built < 3 && <View style={[box(PIECES.floor), styles.outline, { borderColor: "rgba(243,179,62,0.6)" }]} />}
      {built >= 3 && <Animated.View style={[box(PIECES.floor), { backgroundColor: color.yellow }, arriving(3)]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  outline: { borderWidth: 1.5, borderStyle: "dashed", borderColor: "rgba(255,255,255,0.4)" },
});
