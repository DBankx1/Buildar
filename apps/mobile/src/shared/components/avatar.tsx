import { StyleSheet, Text, View } from "react-native";
import { initial, tintFor } from "@/shared/components/faces";
import { color } from "@/theme";

// A person's initial in a coloured circle. Decorative: the name always sits beside it.
// shortcut: initials only, no photo upload yet (no profile photo column or picker); add both together.
export function Avatar({ name, colour, size = 48 }: { name: string; colour: string | null | undefined; size?: number }) {
  const tint = tintFor(colour); // their saved colour (DESIGN UI26)
  return (
    <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: tint }]} aria-hidden>
      <Text style={[styles.text, { fontSize: size * 0.4 }]} maxFontSizeMultiplier={1.2}>{initial(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: color.glassLine },
  text: { color: color.white, fontWeight: "700" },
});
