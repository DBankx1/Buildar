import { ChevronRight } from "lucide-react-native";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { AskButton, type AskState } from "@/features/documents/components/ask-button";
import { FormatTile } from "@/features/documents/components/format-tile";
import type { Format } from "@/features/documents/utils/document-rules";
import { Press } from "@/shared/components/motion";
import { color } from "@/theme";

// One paper in the Documents tab: its file type, name, newest version and status. Opened tens of
// times a day, so it only presses (UI19 rule 7); the page it opens is a native push.
export function DocRow({ name, meta, format, status, trailing, label, first, onPress }: {
  name: string; meta: string; format: Format; status?: ReactNode; trailing?: ReactNode; label: string; first: boolean; onPress: () => void;
}) {
  return (
    <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={[styles.row, !first && styles.divider]}>
      <FormatTile format={format} />
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={2}>{name}</Text>
        <Text style={styles.meta} numberOfLines={1}>{meta}</Text>
        {status && <View style={styles.status}>{status}</View>}
      </View>
      {trailing}
      <ChevronRight size={20} color={color.cement} aria-hidden />
    </Press>
  );
}

// A paper this person may not open: they see that it exists and can ask the owner for it.
export function LockedRow({ name, line, ask, first, onAsk }: {
  name: string; line: string; ask: AskState; first: boolean; onAsk: () => void;
}) {
  return (
    <View style={[styles.row, !first && styles.divider]}>
      <FormatTile format={{ kind: "other", label: "" }} locked />
      <View style={styles.text}>
        <Text style={[styles.name, styles.lockedName]} numberOfLines={2}>{name}</Text>
        <Text style={styles.meta} numberOfLines={2}>{line}</Text>
      </View>
      <AskButton state={ask} paper={name} onPress={onAsk} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 76, paddingVertical: 12 },
  divider: { borderTopWidth: 1, borderTopColor: color.line },
  text: { flex: 1, minWidth: 0 },
  name: { fontSize: 15, fontWeight: "700", color: color.ink, lineHeight: 20 },
  lockedName: { color: color.cement },
  meta: { fontSize: 12, color: color.cement, marginTop: 2, lineHeight: 16 },
  status: { marginTop: 7 },
});
