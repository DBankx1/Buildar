import { StyleSheet, Text, View } from "react-native";
import { dash as t } from "@/strings";
import { color } from "@/theme";

// Initials for the people on a project, overlapping. Read out as one list of names.
// Each person's saved avatar colour (profile.avatar_colour, DESIGN UI26), so they look the same on every screen.
const AVATAR: Record<string, string> = { purple: color.purple, orange: color.waiting, green: color.approved, grey: color.cement };
export const tintFor = (colour: string | null | undefined) => AVATAR[colour ?? ""] ?? color.purple;
export const initial = (name: string) => name.trim().charAt(0).toUpperCase() || "?";

export function Faces({ people }: { people: { name: string; colour: string | null }[] }) {
  if (!people.length) return null;
  return (
    <View accessible accessibilityLabel={t.team(people.map((p) => p.name).join(", "))} style={styles.row}>
      {people.slice(0, 4).map((p, i) => (
        <View key={i} style={[styles.face, { backgroundColor: tintFor(p.colour) }, i > 0 && styles.overlap]}>
          <Text style={styles.text} maxFontSizeMultiplier={1.2}>{initial(p.name)}</Text>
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
