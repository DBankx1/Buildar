import { Eye } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Avatar } from "@/shared/components/avatar";
import { Press, Pulse } from "@/shared/components/motion";
import { docs as t } from "@/strings";
import { color } from "@/theme";

// Someone asked the owner to see a paper. "Let them see it" pulses the card once (UI19 rule 1)
// before the list drops it; the answer is one tap either way (rule 9: two choices).
export function RequestCard({ who, role, paper, when, colour, onAnswer }: {
  who: string; role: string; paper: string; when: string; colour: string | null; onAnswer: (allow: boolean) => void;
}) {
  const [allowed, setAllowed] = useState(false);
  return (
    <Pulse when={allowed} style={styles.pulse}>
      <View style={styles.card}>
        <View style={styles.top}>
          <Avatar name={who} colour={colour} size={40} />
          <View style={styles.text}>
            <Text style={styles.title}>{t.asks(who, paper)}</Text>
            <Text style={styles.meta}>{t.askMeta(role, when)}</Text>
          </View>
        </View>
        <View style={styles.actions}>
          <View style={styles.grow}>
            <Press onPress={() => { setAllowed(true); onAnswer(true); }} disabled={allowed} accessibilityRole="button"
              accessibilityState={{ disabled: allowed }} style={styles.allow}>
              <Eye size={18} color={color.white} aria-hidden />
              <Text style={styles.allowText} numberOfLines={1}>{t.allow(who)}</Text>
            </Press>
          </View>
          <Press onPress={() => onAnswer(false)} disabled={allowed} accessibilityRole="button" style={styles.decline}>
            <Text style={styles.declineText}>{t.decline}</Text>
          </Press>
        </View>
      </View>
    </Pulse>
  );
}

const styles = StyleSheet.create({
  pulse: { borderRadius: 22 },
  card: { borderRadius: 22, padding: 14, backgroundColor: color.askBg, borderWidth: 1, borderColor: color.askLine, gap: 12 },
  top: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  text: { flex: 1 },
  title: { fontSize: 15, fontWeight: "700", color: color.ink, lineHeight: 20 },
  meta: { fontSize: 12, color: color.cement, marginTop: 2 },
  actions: { flexDirection: "row", gap: 8 },
  grow: { flex: 1 },
  allow: { minHeight: 48, borderRadius: 15, backgroundColor: color.purple, flexDirection: "row", gap: 8, alignItems: "center",
    justifyContent: "center", paddingHorizontal: 12 },
  allowText: { fontSize: 15, fontWeight: "700", color: color.white },
  decline: { minHeight: 48, borderRadius: 15, paddingHorizontal: 16, alignItems: "center", justifyContent: "center" },
  declineText: { fontSize: 15, fontWeight: "700", color: color.purple },
});
