import type { LucideIcon } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { Press } from "@/shared/components/motion";
import { Bone, TextBone } from "@/shared/components/skeleton";
import { updates } from "@/strings";
import { card, color } from "@/theme";

const TONE = {
  approved: { bg: color.approvedBg, ink: color.approved },
  problem: { bg: color.problemBg, ink: color.problem },
  waiting: { bg: color.waitingBg, ink: color.waiting },
  none: { bg: color.pill, ink: color.purple },
};

// One line in Updates or Notifications: what happened, where and when. Opens its project.
// An unread line is bolder and carries a dot, with "New" read out first (colour is never the only sign, UI7).
export function FeedRow({ Icon, tone, text, meta, unread = false, onPress }: {
  Icon: LucideIcon; tone: keyof typeof TONE; text: string; meta: string; unread?: boolean; onPress: () => void;
}) {
  const { bg, ink } = TONE[tone];
  return (
    <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={`${unread ? `${updates.unread}. ` : ""}${text}. ${meta}`} style={[card, styles.row]}>
      <View style={[styles.icon, { backgroundColor: bg }]}><Icon size={20} color={ink} aria-hidden /></View>
      <View style={styles.text}>
        <Text style={[styles.title, unread && styles.titleUnread]}>{text}</Text>
        <Text style={styles.meta}>{meta}</Text>
      </View>
      {unread && <View style={styles.dot} />}
    </Press>
  );
}

export function FeedRowSkeleton() {
  return (
    <View style={[card, styles.row]}>
      <Bone w={40} h={40} r={12} />
      <View style={styles.text}>
        <TextBone size={15} w="85%" />
        <TextBone size={13} w="45%" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 20, minHeight: 68 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  text: { flex: 1 },
  title: { fontSize: 15, fontWeight: "500", color: color.ink, lineHeight: 20 },
  titleUnread: { fontWeight: "800" },
  meta: { fontSize: 13, color: color.cement, marginTop: 2 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: color.orange },
});
