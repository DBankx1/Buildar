import { ChevronRight } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { Press, Reveal } from "@/shared/components/motion";
import { docs as t } from "@/strings";
import { color } from "@/theme";

// Every version of a paper on a thread, newest first. A version just added wipes in at the top (UI19 rule 5).
export function VersionList({ versions, onOpen }: {
  versions: { id: string; version: number; line: string }[]; onOpen: (id: string) => void;
}) {
  return (
    <View>
      {versions.map((v, i) => {
        const now = i === 0;
        const row = (
          <Press onPress={() => onOpen(v.id)} accessibilityRole="button" accessibilityLabel={`${now ? t.current : t.older(v.version)}. ${v.line}`}
            style={styles.row}>
            <View style={styles.rail}>
              <View style={[styles.dot, now && styles.dotNow]}>
                <Text style={[styles.num, now && styles.numNow]} maxFontSizeMultiplier={1.2}>{v.version}</Text>
              </View>
              {i < versions.length - 1 && <View style={styles.thread} />}
            </View>
            <View style={styles.text}>
              <Text style={styles.name}>{now ? t.current : t.older(v.version)}</Text>
              <Text style={styles.line}>{v.line}</Text>
            </View>
            <ChevronRight size={18} color={color.cement} aria-hidden />
          </Press>
        );
        return now ? <Reveal key={v.id} ground={color.white}>{row}</Reveal> : <View key={v.id}>{row}</View>;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56 },
  rail: { alignSelf: "stretch", alignItems: "center", justifyContent: "center", width: 26 },
  dot: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: color.pill },
  dotNow: { backgroundColor: color.purple },
  num: { fontSize: 11, fontWeight: "800", color: color.purple },
  numNow: { color: color.white },
  thread: { position: "absolute", top: 41, bottom: -15, width: 2, backgroundColor: color.line },
  text: { flex: 1 },
  name: { fontSize: 14, fontWeight: "700", color: color.ink },
  line: { fontSize: 12, color: color.cement, marginTop: 1 },
});
