import { StyleSheet, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import type { StageStatus } from "@/features/projects/utils/progress";
import { EASE_OUT } from "@/shared/components/motion";
import { Bone } from "@/shared/components/skeleton";
import { color, shadowOrange } from "@/theme";

// One block per stage, laid like a course of blockwork (the Block b mark, DESIGN UI4):
// approved stages are solid purple, the current one is lifted, stages to come are dashed.
// Approving drops the lifted block into place and lifts the next (state indication, 280 ms).
export function StageCourse({ statuses, label, large = false, build = false }: {
  statuses: StageStatus[];
  label: string; // read out instead of the blocks, e.g. "3 of 12 stages approved"
  large?: boolean;
  build?: boolean; // lay the blocks in once when the project opens
}) {
  const reduced = useReducedMotion();
  const current = statuses.findIndex((s) => s !== "approved");
  const lift = large ? -12 : -7;

  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} style={[styles.row, large && styles.rowLarge]}>
      {statuses.map((status, i) => {
        const lifted = i === current && !reduced;
        return (
          <Animated.View
            key={i}
            style={[
              styles.block, large && styles.blockLarge, look[status],
              {
                transform: [{ translateY: lifted ? lift : 0 }],
                transitionProperty: ["transform", "backgroundColor", "borderColor"],
                transitionDuration: 280,
                transitionTimingFunction: EASE_OUT,
              },
              build && !reduced && {
                animationName: { from: { opacity: 0, transform: [{ translateY: lift - 14 }] } },
                animationDuration: 320,
                animationDelay: i * 24,
                animationTimingFunction: EASE_OUT,
                animationFillMode: "backwards",
              },
            ]}
          />
        );
      })}
    </View>
  );
}

// The course while stages load: twelve flat blocks, the usual count (DATA_MODEL template).
export function CourseSkeleton({ large = false }: { large?: boolean }) {
  return (
    <View style={[styles.row, large && styles.rowLarge]}>
      {Array.from({ length: 12 }, (_, i) => <Bone key={i} h={large ? 22 : 14} r={large ? 6 : 4} style={styles.grow} />)}
    </View>
  );
}

const look = StyleSheet.create({
  approved: { backgroundColor: color.purple, borderColor: color.purple, borderStyle: "solid" },
  submitted: { backgroundColor: color.orange, borderColor: color.orange, borderStyle: "solid", boxShadow: shadowOrange },
  in_progress: { backgroundColor: color.blockBuilding, borderColor: color.blockBuilding, borderStyle: "solid" },
  not_started: { backgroundColor: color.blockEmpty, borderColor: color.blockLine, borderStyle: "dashed" },
});

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 4, alignItems: "flex-end", height: 26, paddingTop: 8 },
  rowLarge: { gap: 5, height: 42, paddingTop: 14 },
  block: { flex: 1, height: 14, borderRadius: 4, borderWidth: 1.5 },
  blockLarge: { height: 22, borderRadius: 6 },
  grow: { flex: 1 }, // flex basis 0 wins over the bone's width
});
