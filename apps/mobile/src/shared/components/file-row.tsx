import { Check, FileText } from "lucide-react-native";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { Crossfade, EASE_OUT, Press, Reveal } from "@/shared/components/motion";
import { color } from "@/theme";

// One uploaded file: tap to open it. A new file is uncovered by a wipe (UI19 rule 5), a bar runs while it
// uploads, and the spinner crossfades into a tick once it's in (rule 3). The upload has no byte progress,
// so the bar eases towards the end and stops short until the answer comes (state indication).
export function FileRow({ name, meta, uploading = false, label, onPress }: {
  name: string; meta: string; uploading?: boolean; label: string; onPress?: () => void;
}) {
  const reduced = useReducedMotion();
  return (
    <Reveal ground={color.white} style={styles.clip}>
      <Press onPress={onPress} disabled={uploading || !onPress} accessibilityRole="button" accessibilityLabel={label}
        accessibilityState={{ busy: uploading, disabled: uploading }} style={styles.row}>
        <View style={styles.doc}><FileText size={18} color={color.purple} aria-hidden /></View>
        <View style={styles.grow}>
          <Text style={styles.name} numberOfLines={2}>{name}</Text>
          <Text style={styles.meta}>{meta}</Text>
        </View>
        <Crossfade active={uploading ? "busy" : "done"} style={styles.state} items={{
          busy: <ActivityIndicator size="small" color={color.cement} />,
          done: <Check size={18} color={color.approved} strokeWidth={2.6} aria-hidden />,
        }} />
        {uploading && <Animated.View style={[styles.bar, reduced ? still : fill]} />}
      </Press>
    </Reveal>
  );
}

const fill = {
  animationName: { from: { transform: [{ scaleX: 0 }] }, to: { transform: [{ scaleX: 0.9 }] } },
  animationDuration: 2400, animationTimingFunction: EASE_OUT, animationFillMode: "forwards",
} as const;
const still = { transform: [{ scaleX: 0.9 }] };

const styles = StyleSheet.create({
  clip: { borderRadius: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 56, paddingHorizontal: 10, paddingVertical: 8,
    borderRadius: 14, backgroundColor: color.white, borderWidth: 1, borderColor: color.line, overflow: "hidden" },
  doc: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: color.pill },
  grow: { flex: 1 },
  name: { fontSize: 14, fontWeight: "600", color: color.ink },
  meta: { fontSize: 12, color: color.cement, marginTop: 1 },
  state: { width: 28, height: 28 },
  // Absolute and childless, so scaling it costs no layout.
  bar: {
    position: "absolute", left: 0, right: 0, bottom: 0, height: 3, backgroundColor: color.purple, transformOrigin: "left",
  },
});
