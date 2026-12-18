import { StyleSheet, Text, View } from "react-native";
import { initial, tintFor } from "@/shared/components/faces";
import { card, color } from "@/theme";

// Who is on the project and as what. A few people, so a plain row, not a list.
export function TeamRow({ people }: { people: { name: string; colour: string | null; role: string }[] }) {
  return (
    <View style={styles.row}>
      {people.map((p, i) => (
        <View key={i} style={[card, styles.person]} accessible accessibilityLabel={`${p.name}, ${p.role}`}>
          <View style={[styles.face, { backgroundColor: tintFor(p.colour) }]}>
            <Text style={styles.faceText} maxFontSizeMultiplier={1.2}>{initial(p.name)}</Text>
          </View>
          <Text style={styles.name} numberOfLines={1}>{p.name}</Text>
          <Text style={styles.role} numberOfLines={1}>{p.role}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 10, paddingHorizontal: 20 },
  person: { flexGrow: 1, flexBasis: 100, alignItems: "center", padding: 12, borderRadius: 18 },
  face: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", marginBottom: 6 },
  faceText: { color: color.white, fontWeight: "700", fontSize: 13 },
  name: { fontSize: 14, fontWeight: "700", color: color.ink },
  role: { fontSize: 12, color: color.cement },
});
