import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { EASE_OUT, Press } from "@/shared/components/motion";
import { setup as t } from "@/strings";
import { color } from "@/theme";

// Where the owner lives: five radio chips on purple (DM34), each with its flag. The picked chip fills white.
export function CountryPicker({ value, onChange }: { value: string | null; onChange: (code: string) => void }) {
  return (
    <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t.liveIn}>
      {t.countries.map((c) => {
        const on = c.code === value;
        return (
          <Press key={c.code} onPress={() => onChange(c.code)} accessibilityRole="radio" accessibilityLabel={c.label}
            accessibilityState={{ checked: on }} style={[styles.chip, {
              backgroundColor: on ? color.white : "transparent", borderColor: on ? color.white : color.onPurpleBorder,
              transitionProperty: ["backgroundColor", "borderColor"], transitionDuration: 160, transitionTimingFunction: EASE_OUT,
            }]}>
            <Text style={styles.flag} aria-hidden>{c.flag}</Text>
            <Animated.Text style={[styles.text, {
              color: on ? color.purple : color.white, transitionProperty: "color", transitionDuration: 160, transitionTimingFunction: EASE_OUT,
            }]}>{c.label}</Animated.Text>
          </Press>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 48, paddingLeft: 12, paddingRight: 16, paddingVertical: 8, borderRadius: 24, borderWidth: 1.5, flexDirection: "row",
    alignItems: "center", gap: 8 }, // 48 dp: UI19 rule 8
  flag: { fontSize: 20 },
  text: { fontSize: 15, fontWeight: "600" },
});
