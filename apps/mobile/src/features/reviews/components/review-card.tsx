import { Image } from "expo-image";
import { Eye } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { initial, tintFor } from "@/shared/components/faces";
import { Press } from "@/shared/components/motion";
import { signedImage } from "@/shared/utils/signed-image";
import { dash as t } from "@/strings";
import { color, radius, shadow } from "@/theme";

// A stage the contractor sent for review, with its first photos and one action (Hick's law).
export function ReviewCard({ title, meta, by, byColour, thumbs, onOpen }: {
  title: string; meta: string; by: string; byColour: string | null; thumbs: { url: string; label: string }[]; onOpen: () => void;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.who}>
        <View style={[styles.face, { backgroundColor: tintFor(byColour) }]} aria-hidden>
          <Text style={styles.faceText} maxFontSizeMultiplier={1.2}>{initial(by)}</Text>
        </View>
        <View style={styles.grow}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.meta}>{meta}</Text>
        </View>
      </View>
      {thumbs.length > 0 && (
        <View style={styles.thumbs}>
          {thumbs.slice(0, 3).map((p, i) => (
            <Image key={i} source={signedImage(p.url)} style={[styles.thumb, i === 0 && styles.first]} contentFit="cover" transition={150}
              alt={p.label} accessible accessibilityRole="image" accessibilityLabel={p.label} />
          ))}
        </View>
      )}
      <Press onPress={onOpen} accessibilityRole="button" style={styles.button}>
        <Eye size={20} color={color.white} aria-hidden />
        <Text style={styles.buttonText}>{t.reviewPhotos}</Text>
      </Press>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, padding: 18, gap: 14, backgroundColor: color.askBg, borderWidth: 1, borderColor: color.askLine, boxShadow: shadow },
  who: { flexDirection: "row", alignItems: "center", gap: 10 },
  face: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  faceText: { color: color.white, fontWeight: "700", fontSize: 13 },
  grow: { flex: 1 },
  title: { fontSize: 17, fontWeight: "700", color: color.ink, lineHeight: 22 },
  meta: { fontSize: 13, color: color.cement, marginTop: 2 },
  thumbs: { flexDirection: "row", gap: 6, height: 92 },
  thumb: { flex: 1, borderRadius: radius },
  first: { flex: 1.4 },
  button: { minHeight: 52, borderRadius: 16, backgroundColor: color.waiting, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center" },
  buttonText: { color: color.white, fontSize: 16, fontWeight: "700" },
});
