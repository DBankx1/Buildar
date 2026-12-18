import { PencilRuler, type LucideIcon } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { SolidButton } from "@/shared/components/solid-button";
import { color, shadow } from "@/theme";

// Setup as the contractor sees it on Overview: what the owner is doing, or the drawings waiting for them.
// With an action it takes the "needs your action" tint, like a review waiting for the owner (UI7).
export function SetupNote({ title, body, action, Icon = PencilRuler }: {
  title: string; body: string; action?: { label: string; onPress: () => void }; Icon?: LucideIcon;
}) {
  return (
    <View style={[styles.card, action && styles.ask]}>
      <View style={styles.head}>
        <View style={[styles.icon, action && styles.iconAsk]}><Icon size={20} color={action ? color.white : color.purple} aria-hidden /></View>
        <View style={styles.grow}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.body}>{body}</Text>
        </View>
      </View>
      {action && <SolidButton label={action.label} onPress={action.onPress} />}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, padding: 18, gap: 14, backgroundColor: color.glass, borderWidth: 1, borderColor: color.glassLine, boxShadow: shadow },
  ask: { backgroundColor: color.askBg, borderColor: color.askLine },
  head: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: color.pill },
  iconAsk: { backgroundColor: color.orange },
  grow: { flex: 1, gap: 4 },
  title: { fontSize: 17, fontWeight: "700", color: color.ink, lineHeight: 22 },
  body: { fontSize: 14, lineHeight: 20, color: color.cement },
});
