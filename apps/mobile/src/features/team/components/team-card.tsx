import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { Crossfade, EASE_OUT, Pulse } from "@/shared/components/motion";
import { setup as t } from "@/strings";
import { color, radius, type } from "@/theme";

// The card that shows what the team sees, and doubles as setup progress (DESIGN UI18):
// done lines can be tapped to change, the current line is marked, later lines say "Next".
export type Row = {
  label: string;
  value?: string | null;
  state: "done" | "current" | "next" | "wait" | "plain";
  you?: boolean;
  onPress?: () => void;
};

export function TeamCard({ name, line, ownerCurrent = false, rows }: {
  name: string; line: string; ownerCurrent?: boolean; rows: Row[];
}) {
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
  return (
    <View style={styles.card}>
      {/* Pulses once when About you is saved (UI19 rule 1). */}
      <Pulse when={!ownerCurrent}>
        <Animated.View style={[styles.who, mark(ownerCurrent ? "current" : "plain")]}>
          <View style={styles.avatar} importantForAccessibility="no-hide-descendants">
            <Text style={styles.initials} maxFontSizeMultiplier={1.2}>{initials}</Text>
          </View>
          <View style={styles.flex}>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.line}>{line}</Text>
          </View>
        </Animated.View>
      </Pulse>
      {rows.map((r) => <CardRow key={r.label} row={r} />)}
    </View>
  );
}

// A line pulses when it becomes done; its chevron crossfades in (rules 1 and 3).
// Rows are tapped often, so pressing only tints, no scale (rule 7).
function CardRow({ row: r }: { row: Row }) {
  const value = r.state === "next" ? t.next : r.value || "…";
  return (
    <Pulse when={r.state === "done"}>
      <Pressable
        onPress={r.onPress}
        disabled={!r.onPress}
        accessibilityRole={r.onPress ? "button" : undefined}
        accessibilityLabel={r.onPress ? `${t.editRow(r.label)}: ${value}` : `${r.label}: ${value}`}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <Animated.View style={[styles.row, mark(r.state)]}>
          <Text style={styles.label}>{r.label}</Text>
          <Text style={[styles.value, styles[r.state]]} numberOfLines={2}>{value}</Text>
          {r.you && <Text style={styles.you}>{t.you}</Text>}
          <Crossfade active={r.onPress ? "edit" : "none"} style={styles.icon} items={{
            edit: <Text style={styles.chevron} importantForAccessibility="no">›</Text>,
            none: null,
          }} />
        </Animated.View>
      </Pressable>
    </Pulse>
  );
}

// The current and waiting lines are marked by a left bar and a tint, which move smoothly between lines.
function mark(state: Row["state"]) {
  const tone = state === "current" ? [color.purple, color.concrete] : state === "wait" ? [color.waiting, color.waitingBg] : ["transparent", "transparent"];
  return {
    borderLeftColor: tone[0], backgroundColor: tone[1],
    transitionProperty: ["borderLeftColor", "backgroundColor"] as ("borderLeftColor" | "backgroundColor")[],
    transitionDuration: 200, transitionTimingFunction: EASE_OUT,
  };
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.white, borderRadius: radius, overflow: "hidden" },
  flex: { flex: 1 },
  who: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, paddingRight: 16, paddingLeft: 12, borderLeftWidth: 4, borderLeftColor: "transparent" },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.purple, alignItems: "center", justifyContent: "center" },
  initials: { color: color.yellow, fontWeight: "700", fontSize: 15 },
  name: { fontSize: 16, fontWeight: "700", color: color.ink },
  line: { fontSize: type.label, color: color.cement, marginTop: 2 },
  row: {
    flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, paddingVertical: 8, paddingLeft: 12, paddingRight: 16,
    borderTopWidth: 1, borderTopColor: color.line, borderLeftWidth: 4, borderLeftColor: "transparent",
  },
  pressed: { backgroundColor: color.pressed },
  label: { width: 84, fontSize: 14, color: color.cement },
  value: { flex: 1, textAlign: "right", fontSize: 14, fontWeight: "600", color: color.ink },
  done: {},
  current: {},
  plain: {},
  next: { fontWeight: "400", color: color.cement },
  wait: { color: color.waiting },
  you: { fontSize: 12, fontWeight: "700", color: color.approved, backgroundColor: color.approvedBg, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, overflow: "hidden" },
  icon: { width: 12, height: 24 },
  chevron: { fontSize: 20, color: color.cement, marginTop: -2 },
});
