import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import type { BudgetSlab } from "@/features/budget/utils/budget-rules";
import { EASE_OUT } from "@/shared/components/motion";
import { color } from "@/theme";

// One slab per stage, coloured by whose move it is: agreed green, your turn orange, theirs outlined (UI7: the words
// beside it say the same). A slab changes colour in place when its stage moves.
export function BudgetSlabs({ states, label, agreed, height = 14 }: { states: BudgetSlab[]; label: string; agreed: number; height?: number }) {
  return (
    <View style={styles.row} accessible accessibilityRole="progressbar" accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: states.length, now: agreed }}>
      {states.map((s, i) => (
        <Animated.View key={i} style={[styles.slab, { height }, styles[s], {
          transitionProperty: ["backgroundColor", "borderColor"], transitionDuration: 200, transitionTimingFunction: EASE_OUT,
        }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 4 },
  slab: { flex: 1, borderRadius: 4, borderWidth: 1.5 },
  agreed: { backgroundColor: color.approved, borderColor: color.approved },
  yours: { backgroundColor: color.orange, borderColor: color.orange },
  theirs: { backgroundColor: "transparent", borderColor: color.bone },
  proposed: { backgroundColor: color.bone, borderColor: "transparent" },
});
