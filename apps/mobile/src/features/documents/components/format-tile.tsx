import { Lock } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import type { Format } from "@/features/documents/utils/document-rules";
import { color } from "@/theme";

// A small sheet of paper with a folded corner and the file type, read before the name. Decorative:
// the row reads the name out. Photos are warm, PDFs purple, everything else grey; locked shows a padlock.
export function FormatTile({ format, locked = false, large = false }: { format: Format; locked?: boolean; large?: boolean }) {
  const tone = locked || format.kind === "other" ? tones.other : format.kind === "image" ? tones.image : tones.pdf;
  return (
    <View style={[styles.tile, large && styles.large, { backgroundColor: tone.bg, borderColor: tone.line }]} aria-hidden>
      <View style={[styles.fold, large && styles.foldLarge, { borderColor: tone.line }]} />
      {locked ? <Lock size={large ? 28 : 18} color={color.cement} /> : (
        <>
          <View style={[styles.lines, large && styles.linesLarge]}>
            {[0, 1, 2].map((i) => <View key={i} style={[styles.line, { backgroundColor: tone.ink }]} />)}
          </View>
          <Text style={[styles.label, large && styles.labelLarge, { color: tone.ink }]} maxFontSizeMultiplier={1}>{format.label}</Text>
        </>
      )}
    </View>
  );
}

const tones = {
  pdf: { bg: color.white, line: color.line, ink: color.purple },
  image: { bg: color.askBg, line: color.askLine, ink: color.waiting },
  other: { bg: color.line, line: color.joint, ink: color.cement },
};

const styles = StyleSheet.create({
  tile: { width: 44, height: 52, borderRadius: 10, borderWidth: 1, alignItems: "center", justifyContent: "flex-end",
    paddingBottom: 6, overflow: "hidden" },
  large: { width: 96, height: 116, borderRadius: 16, paddingBottom: 14 },
  // The folded corner: a small square of the ground, its edge showing the fold.
  fold: { position: "absolute", top: -1, right: -1, width: 14, height: 14, backgroundColor: color.ground,
    borderLeftWidth: 1, borderBottomWidth: 1, borderBottomLeftRadius: 4 },
  foldLarge: { width: 26, height: 26, borderBottomLeftRadius: 8 },
  lines: { position: "absolute", top: 13, left: 8, right: 8, gap: 3 },
  linesLarge: { top: 30, left: 18, right: 18, gap: 8 },
  line: { height: 2, borderRadius: 1, opacity: 0.25 },
  label: { fontSize: 10, fontWeight: "800", letterSpacing: 0.4 },
  labelLarge: { fontSize: 16 },
});
