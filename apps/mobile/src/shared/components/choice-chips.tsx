import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { EASE_OUT, Press } from "@/shared/components/motion";
import { Bone, Skeleton } from "@/shared/components/skeleton";
import { color } from "@/theme";

// A wrap of chips to pick one from; tapping the chosen one again clears it. The fill changes colour
// in 180 ms (a small state change, UI19).
export function ChoiceChips({ label, options, value, onChange }: {
  label: string; options: { key: string; label: string }[]; value: string | null; onChange: (key: string | null) => void;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.wrap}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Press key={o.key} onPress={() => onChange(on ? null : o.key)} accessibilityRole="radio" accessibilityState={{ checked: on }}
            accessibilityLabel={o.label} style={[styles.chip, {
              backgroundColor: on ? color.purple : color.white, borderColor: on ? color.purple : color.joint,
              transitionProperty: ["backgroundColor", "borderColor"], transitionDuration: 180, transitionTimingFunction: EASE_OUT,
            }]}>
            <Animated.Text style={[styles.text, {
              color: on ? color.white : color.ink, transitionProperty: "color", transitionDuration: 180, transitionTimingFunction: EASE_OUT,
            }]}>{o.label}</Animated.Text>
          </Press>
        );
      })}
    </View>
  );
}

// The chips while their options load, on the same wrap.
export function ChoiceChipsSkeleton() {
  return <Skeleton style={styles.wrap}>{[150, 110, 170, 130].map((w, i) => <Bone key={i} w={w} h={48} r={24} />)}</Skeleton>;
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 48, borderRadius: 24, borderWidth: 1.5, paddingHorizontal: 14, justifyContent: "center" },
  text: { fontSize: 14, fontWeight: "600" },
});
