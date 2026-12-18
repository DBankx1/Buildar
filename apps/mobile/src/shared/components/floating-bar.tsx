import type { LucideIcon } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EASE_OUT, Press } from "@/shared/components/motion";
import { card, color } from "@/theme";

export type BarItem = {
  key: string;
  label: string;
  Icon: LucideIcon;
  badge?: number;
  badgeTone?: "waiting" | "problem";
  disabled?: boolean;
};

// The one floating bar (DESIGN UI11). Home and a project each place it in the same spot; its
// contents crossfade in with scale and blur, so it reads as one bar changing (UI19 rules 2, 3).
// With `active` it is a tab bar: a pill sits behind the chosen tab and the content never animates.
export function FloatingBar({ items, active, onSelect, center }: {
  items: BarItem[];
  active?: string;
  onSelect: (key: string) => void;
  center?: { label: string; Icon: LucideIcon; count: number; onPress: () => void; disabled?: boolean };
}) {
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const [spots, setSpots] = useState<Record<string, { x: number; width: number }>>({});
  const pill = active ? spots[active] : undefined;
  const half = Math.ceil(items.length / 2);

  const button = (item: BarItem) => {
    const on = item.key === active;
    const tint = on ? color.purple : color.cement;
    return (
      <View key={item.key} style={styles.slot} onLayout={(e) => {
        const { x, width } = e.nativeEvent.layout;
        setSpots((s) => (s[item.key]?.x === x && s[item.key]?.width === width ? s : { ...s, [item.key]: { x, width } }));
      }}>
        <Press
          onPress={() => onSelect(item.key)}
          disabled={item.disabled}
          accessibilityRole={active ? "tab" : "button"}
          accessibilityState={{ selected: on, disabled: item.disabled }}
          accessibilityLabel={item.badge ? `${item.label}, ${item.badge}` : item.label}
          style={[styles.item, item.disabled && styles.off]}
        >
          <View>
            <item.Icon size={22} color={tint} strokeWidth={on ? 2.4 : 1.9} aria-hidden />
            {!!item.badge && (
              <View style={[styles.badge, item.badgeTone === "problem" ? styles.problem : styles.waiting]}>
                <Text style={styles.badgeText} maxFontSizeMultiplier={1.2}>{item.badge > 99 ? "99+" : item.badge}</Text>
              </View>
            )}
          </View>
          <Text style={[styles.label, { color: tint }, on && styles.labelOn]} numberOfLines={1} maxFontSizeMultiplier={1.3}>{item.label}</Text>
        </Press>
      </View>
    );
  };

  return (
    <View style={[card, styles.bar, { bottom: insets.bottom + 12 }]} accessibilityRole={active ? "tablist" : undefined}>
      {pill && (
        <Animated.View pointerEvents="none" style={[styles.pill, {
          width: pill.width, transform: [{ translateX: pill.x }],
          transitionProperty: ["transform", "width"], transitionDuration: reduced ? 0 : 280, transitionTimingFunction: EASE_OUT,
        }]} />
      )}
      <Animated.View style={[styles.set, !reduced && {
        animationName: { from: { opacity: 0, transform: [{ scale: 0.92 }], filter: [{ blur: 4 }] } },
        animationDuration: 240, animationTimingFunction: EASE_OUT,
      }]}>
        {items.slice(0, center ? half : items.length).map(button)}
        {center && (
          <View style={styles.slot}>
            <Press
              onPress={center.onPress}
              disabled={center.disabled}
              accessibilityRole="button"
              accessibilityLabel={center.label}
              accessibilityState={{ disabled: center.disabled }}
              style={[styles.fab, center.disabled && styles.off]}
            >
              <center.Icon size={26} color={color.white} strokeWidth={2.2} aria-hidden />
              {center.count > 0 && (
                <View style={[styles.badge, styles.fabBadge, styles.waiting]}>
                  <Text style={styles.badgeText} maxFontSizeMultiplier={1.2}>{center.count}</Text>
                </View>
              )}
            </Press>
          </View>
        )}
        {center && items.slice(half).map(button)}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: color.bar, position: "absolute", left: 16, right: 16, minHeight: 72, borderRadius: 28, paddingHorizontal: 6, justifyContent: "center" },
  set: { flexDirection: "row", alignItems: "center" },
  slot: { flex: 1, alignItems: "center" },
  item: { minHeight: 56, minWidth: 56, alignItems: "center", justifyContent: "center", gap: 3, paddingHorizontal: 4 },
  off: { opacity: 0.4 },
  label: { fontSize: 11 },
  labelOn: { fontWeight: "700" },
  pill: { position: "absolute", left: 6, top: 8, bottom: 8, borderRadius: 20, backgroundColor: color.pill },
  badge: { position: "absolute", top: -6, right: -12, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5,
    alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: color.white },
  waiting: { backgroundColor: color.waiting },
  problem: { backgroundColor: color.problem },
  badgeText: { color: color.white, fontSize: 11, fontWeight: "800" },
  fab: { width: 62, height: 62, borderRadius: 31, marginTop: -34, backgroundColor: color.purple, alignItems: "center", justifyContent: "center",
    borderWidth: 5, borderColor: color.glassLine },
  fabBadge: { top: -4, right: -4, minWidth: 22, height: 22, borderRadius: 11 },
});
