import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { EASE_OUT } from "@/components/motion";
import type { StepState } from "@/lib/setup";
import { color, shadowOrange } from "@/theme";

// Setup as the foundation under the build: one flat slab per step, laid before the stage course (DESIGN UI20).
// A slab set while the screen is open drops into place once (rare, so it may be felt: UI19 rule 7).
export function SetupFooting({ states, label, large = false }: {
  states: StepState[];
  label: string; // read out instead of the slabs, e.g. "2 of 5 setup steps done"
  large?: boolean;
}) {
  const reduced = useReducedMotion();
  const [shown] = useState(states); // what was laid when this mounted; only later changes drop in

  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} style={[styles.row, large && styles.rowLarge]}>
      {states.map((state, i) => {
        const set = state !== "todo";
        const fresh = set && shown[i] === "todo" && !reduced;
        return (
          <Animated.View
            key={`${i}-${set}`} // a slab that sets remounts, so its drop plays once
            style={[
              styles.slab, large && styles.slabLarge, look[state],
              { transitionProperty: ["backgroundColor", "borderColor"], transitionDuration: 280, transitionTimingFunction: EASE_OUT },
              fresh && drop,
            ]}
          />
        );
      })}
    </View>
  );
}

const drop = {
  animationName: {
    from: { opacity: 0, transform: [{ translateY: -14 }] },
    "60%": { opacity: 1, transform: [{ translateY: 1.5 }] },
    to: { opacity: 1, transform: [{ translateY: 0 }] },
  },
  animationDuration: 420,
  animationTimingFunction: EASE_OUT,
  animationFillMode: "backwards",
} as const;

const look = StyleSheet.create({
  todo: { backgroundColor: color.blockEmpty, borderColor: color.blockLine, borderStyle: "dashed" },
  added: { backgroundColor: color.purple, borderColor: color.purple, borderStyle: "solid" },
  done: { backgroundColor: color.purple, borderColor: color.purple, borderStyle: "solid" },
  waiting: { backgroundColor: color.orange, borderColor: color.orange, borderStyle: "solid", boxShadow: shadowOrange },
});

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 5, paddingVertical: 6 },
  rowLarge: { gap: 6 },
  slab: { flex: 1, height: 12, borderRadius: 3, borderWidth: 1.5 },
  slabLarge: { height: 16, borderRadius: 4 },
});
