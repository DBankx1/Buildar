import type { LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Avatar } from "@/shared/components/avatar";
import { card, color } from "@/theme";

// A titled glass panel on a document's page: approval, who can see it, who opened it, versions.
export function DocPanel({ Icon, title, note, children }: { Icon: LucideIcon; title: string; note?: string; children: ReactNode }) {
  return (
    <View style={[card, styles.panel]}>
      <View style={styles.head}>
        <Icon size={18} color={color.purple} aria-hidden />
        <Text style={styles.title} accessibilityRole="header">{title}</Text>
        {note && <Text style={styles.note}>{note}</Text>}
      </View>
      {children}
    </View>
  );
}

// One person in a panel, with what they can do or did, and an optional control at the end.
export function DocPerson({ name, detail, colour, first, children }: { name: string; detail: string; colour: string | null; first: boolean; children?: ReactNode }) {
  return (
    <View style={[styles.person, !first && styles.divider]}>
      <Avatar name={name} colour={colour} size={40} />
      <View style={styles.text} accessible={!children} accessibilityLabel={`${name}, ${detail}`}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { padding: 16, gap: 4 },
  head: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  title: { fontSize: 16, fontWeight: "700", color: color.ink },
  note: { flex: 1, textAlign: "right", fontSize: 12, color: color.cement },
  person: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64, paddingVertical: 8 },
  divider: { borderTopWidth: 1, borderTopColor: color.line },
  text: { flex: 1, minWidth: 0 },
  name: { fontSize: 15, fontWeight: "700", color: color.ink },
  detail: { fontSize: 12, color: color.cement, marginTop: 2, lineHeight: 16 },
});
