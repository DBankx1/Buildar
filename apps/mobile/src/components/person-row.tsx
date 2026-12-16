import { StyleSheet, Text, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { tintFor } from "@/components/faces";
import { Bone, TextBone } from "@/components/skeleton";
import { card, color } from "@/theme";

// Someone on your projects, and what they are on each.
export function PersonRow({ name, detail, index }: { name: string; detail: string; index: number }) {
  return (
    <View style={[card, styles.row]} accessible accessibilityLabel={`${name}, ${detail}`}>
      <Avatar name={name} size={44} tint={tintFor(index)} />
      <View style={styles.text}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
    </View>
  );
}

export function PersonRowSkeleton() {
  return (
    <View style={[card, styles.row]}>
      <Bone w={44} h={44} r={22} />
      <View style={styles.text}>
        <TextBone size={16} w="50%" />
        <TextBone size={13} w="70%" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 20, minHeight: 72 },
  text: { flex: 1 },
  name: { fontSize: 16, fontWeight: "700", color: color.ink },
  detail: { fontSize: 13, color: color.cement, marginTop: 2, lineHeight: 18 },
});
