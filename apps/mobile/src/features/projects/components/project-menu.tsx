import type { LucideIcon } from "lucide-react-native";
import { useEffect } from "react";
import { BackHandler, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { EASE_OUT, Press } from "@/shared/components/motion";
import { card, color } from "@/theme";

export type MenuAction = { key: string; label: string; hint: string; Icon: LucideIcon; onPress: () => void };

const IN = 200; // occasional, so standard motion under 300 ms (UI19 rule 7)
const STAGGER = 40;

// The menu under the ⋮ button. The card grows out of the button's corner (UI19 rule 2), its rows follow one
// after another, and the page behind dims (rule 6); a tap outside or Android Back closes it.
// Always mounted, so opening and closing are CSS transitions that can turn around mid-way.
// Reduce motion: opacity only. `top` is the card's distance from the top of the screen.
export function ProjectMenu({ open, top, actions, onClose }: { open: boolean; top: number; actions: MenuAction[]; onClose: () => void }) {
  const reduced = useReducedMotion();
  const { height } = useWindowDimensions();
  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { onClose(); return true; });
    return () => sub.remove();
  }, [open, onClose]);
  const fade = { transitionProperty: "opacity", transitionDuration: IN, transitionTimingFunction: EASE_OUT } as const;

  return (
    <>
      <Animated.View pointerEvents={open ? "auto" : "none"} style={[styles.scrim, { height, opacity: open ? 1 : 0 }, fade]}>
        {/* Screen readers close it with the ✕ button instead. */}
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false} importantForAccessibility="no-hide-descendants" />
      </Animated.View>
      <Animated.View
        pointerEvents={open ? "auto" : "none"}
        aria-hidden={!open}
        style={[card, styles.card, { top }, {
          opacity: open ? 1 : 0,
          transform: [{ scale: open || reduced ? 1 : 0.9 }],
          transitionProperty: ["opacity", "transform"], transitionDuration: IN, transitionTimingFunction: EASE_OUT,
        }]}
      >
        {actions.map((a, i) => (
          <Animated.View key={a.key} style={{
            opacity: open ? 1 : 0, transform: [{ translateY: open || reduced ? 0 : -6 }],
            transitionProperty: ["opacity", "transform"], transitionDuration: IN, transitionTimingFunction: EASE_OUT,
            transitionDelay: open && !reduced ? 60 + i * STAGGER : 0, // in one after another, out together
          }}>
            {i > 0 && <View style={styles.rule} />}
            <Press onPress={() => { onClose(); a.onPress(); }} accessibilityRole="menuitem" accessibilityLabel={a.label} accessibilityHint={a.hint} style={styles.row}>
              <View style={styles.icon}><a.Icon size={20} color={color.purple} aria-hidden /></View>
              <View style={styles.words}>
                <Text style={styles.label}>{a.label}</Text>
                <Text style={styles.hint}>{a.hint}</Text>
              </View>
            </Press>
          </Animated.View>
        ))}
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  scrim: { position: "absolute", top: 0, left: 0, right: 0, backgroundColor: color.scrim },
  card: { position: "absolute", right: 16, width: 250, borderRadius: 22, paddingVertical: 6, transformOrigin: "top right" },
  rule: { height: StyleSheet.hairlineWidth, backgroundColor: color.line, marginLeft: 64 },
  row: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 12, paddingVertical: 8 },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: color.pill },
  words: { flex: 1 },
  label: { fontSize: 16, fontWeight: "700", color: color.ink },
  hint: { fontSize: 13, lineHeight: 18, color: color.cement },
});
