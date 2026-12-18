import { StyleSheet, View } from "react-native";
import Animated, { interpolate, interpolateColor, useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { color } from "@/theme";

// Where you are in the row: the photo in front is a purple pill, the rest dots. The pill stretches out of one dot and
// into the next as you swipe, tied to the finger (spatial consistency), and dots shrink towards the ends so it's plain
// there are more. Each dot is absolute and childless, so growing its width moves no one else's layout.
const DOT = 7;
const PILL = 22;
const DOT_GAP = 7;
// How wide dot i is when the row stands at `at` (in photos): a full pill in front, sharing the stretch while between two.
const widthAt = (i: number, at: number) => {
  "worklet";
  return DOT + (PILL - DOT) * Math.max(0, 1 - Math.abs(i - at));
};

export function PhotoPager({ count, x, offset, step }: { count: number; x: SharedValue<number>; offset: number; step: number }) {
  return (
    <View style={[styles.pager, { width: count * DOT + (count - 1) * DOT_GAP + PILL - DOT }]} aria-hidden>
      {Array.from({ length: count }, (_, i) => <Dot key={i} index={i} count={count} x={x} offset={offset} step={step} />)}
    </View>
  );
}

function Dot({ index, count, x, offset, step }: { index: number; count: number; x: SharedValue<number>; offset: number; step: number }) {
  const style = useAnimatedStyle(() => {
    const at = Math.min(Math.max(0, (x.get() - offset) / step), count - 1);
    let left = 0;
    for (let j = 0; j < index; j++) left += widthAt(j, at) + DOT_GAP;
    const far = Math.abs(index - at);
    const shrink = count > 5 ? interpolate(far, [1, 2, 3], [1, 0.55, 0], "clamp") : 1;
    return {
      left,
      width: widthAt(index, at),
      backgroundColor: interpolateColor(Math.min(far, 1), [0, 1], [color.purple, color.blockLine]),
      transform: [{ scale: shrink }],
    };
  });
  return <Animated.View style={[styles.dot, style]} />;
}

const styles = StyleSheet.create({
  pager: { alignSelf: "center", height: 14 },
  dot: { position: "absolute", top: (14 - DOT) / 2, height: DOT, borderRadius: DOT / 2 },
});
