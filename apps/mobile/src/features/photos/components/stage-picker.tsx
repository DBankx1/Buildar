import * as Haptics from "expo-haptics";
import { Check, ChevronDown } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import type { StageChoice } from "@/features/photos/repositories/photo-repository";
import { StageIcon } from "@/features/projects/components/stage-icon";
import { EASE_OUT, GROW, Press } from "@/shared/components/motion";
import { sitePhotos as t } from "@/strings";
import { card, color } from "@/theme";

// Which stage a new photo is for: one row showing the choice, which opens in place into the list (UI19 rule 2).
// The choices are the stage being built, the stages before it, and no stage (a general photo of the site).
const NONE = { id: null, name: t.noStage, position: null };
export function StagePicker({ choices, value, onChange }: { choices: StageChoice[]; value: string | null; onChange: (id: string | null) => void }) {
  const [open, setOpen] = useState(false);
  if (!choices.length) return null;
  const all = [...choices, NONE];
  const chosen = all.find((c) => c.id === value) ?? NONE;
  const note = chosen.id === null ? t.noStageNote : chosen.id === choices[0].id ? t.building : t.earlier;
  return (
    <Animated.View layout={GROW} style={[card, styles.box]}>
      <Press onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityLabel={`${t.stageFor}: ${chosen.name}`}
        accessibilityState={{ expanded: open }} style={styles.row}>
        <View style={[styles.icon, styles.iconNow]}><StageIcon position={chosen.position} color={color.white} /></View>
        <View style={styles.grow}>
          <Text style={styles.name}>{chosen.name}</Text>
          <Text style={styles.note}>{note}</Text>
        </View>
        <Animated.View style={{ transform: [{ rotate: open ? "180deg" : "0deg" }], transitionProperty: "transform", transitionDuration: 250, transitionTimingFunction: EASE_OUT }}>
          <ChevronDown size={22} color={color.cement} aria-hidden />
        </Animated.View>
      </Press>
      {open && (
        <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} accessibilityRole="radiogroup" accessibilityLabel={t.stageFor}>
          {all.map((c) => {
            const on = c.id === chosen.id;
            return (
              <Press key={c.id ?? "none"} onPress={() => { Haptics.selectionAsync(); onChange(c.id); setOpen(false); }}
                accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={c.name} style={styles.option}>
                <View style={styles.icon}><StageIcon position={c.position} color={color.purple} /></View>
                <Text style={[styles.optionText, on && styles.on]}>{c.name}</Text>
                {on && <Check size={20} color={color.purple} strokeWidth={2.4} aria-hidden />}
              </Press>
            );
          })}
        </Animated.View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: "hidden", borderRadius: 20 },
  row: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 10 },
  grow: { flex: 1 },
  icon: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: color.pill },
  iconNow: { backgroundColor: color.purple },
  name: { fontSize: 16, fontWeight: "700", color: color.ink },
  note: { fontSize: 13, color: color.cement, marginTop: 1 },
  option: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 6,
    borderTopWidth: 1, borderTopColor: color.line },
  optionText: { flex: 1, fontSize: 15, color: color.ink },
  on: { fontWeight: "700" },
});
