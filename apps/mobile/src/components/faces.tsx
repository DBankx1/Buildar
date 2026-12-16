import { StyleSheet, Text, View } from "react-native";
import { dash as t } from "@/strings";
import { color } from "@/theme";

// Initials for the people on a project, overlapping. Read out as one list of names.
const TINTS = [color.waiting, color.approved, color.cement, color.purple];
export const tintFor = (i: number) => TINTS[i % TINTS.length];
export const initial = (name: string) => name.trim().charAt(0).toUpperCase() || "?";

export function Faces({ names }: { names: string[] }) {
  if (!names.length) return null;
  return (
    <View accessible accessibilityLabel={t.team(names.join(", "))} style={styles.row}>
      {names.slice(0, 4).map((name, i) => (
        <View key={i} style={[styles.face, { backgroundColor: tintFor(i) }, i > 0 && styles.overlap]}>
          <Text style={styles.text} maxFontSizeMultiplier={1.2}>{initial(name)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row" },
  face: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: color.white },
  overlap: { marginLeft: -8 },
  text: { color: color.white, fontSize: 11, fontWeight: "700" },
});
