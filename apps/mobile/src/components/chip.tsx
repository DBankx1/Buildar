import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { color } from "@/theme";

// A status word on its tint (DESIGN UI7): never colour alone.
export type Tone = "waiting" | "approved" | "problem" | "photo";

export function Chip({ tone, icon, children }: { tone: Tone; icon?: ReactNode; children: string }) {
  return (
    <View style={[styles.chip, bg[tone]]}>
      {icon}
      <Text style={[styles.text, fg[tone]]} numberOfLines={1}>{children}</Text>
    </View>
  );
}

const bg = StyleSheet.create({
  waiting: { backgroundColor: color.waitingBg },
  approved: { backgroundColor: color.approvedBg },
  problem: { backgroundColor: color.problemBg },
  photo: { backgroundColor: color.onPhoto, borderWidth: 1, borderColor: color.onPhotoLine },
});
const fg = StyleSheet.create({
  waiting: { color: color.waiting },
  approved: { color: color.approved },
  problem: { color: color.problem },
  photo: { color: color.white },
});
const styles = StyleSheet.create({
  chip: { flexDirection: "row", alignItems: "center", gap: 5, minHeight: 28, paddingHorizontal: 10, borderRadius: 14, alignSelf: "flex-start" },
  text: { fontSize: 12, fontWeight: "700" },
});
