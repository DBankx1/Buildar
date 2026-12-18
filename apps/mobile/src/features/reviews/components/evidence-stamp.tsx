import { Check } from "lucide-react-native";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { onSite } from "@/features/site/utils/site-geo";
import { distance, when } from "@/shared/utils/format";
import { dash as t } from "@/strings";
import { color } from "@/theme";

// The strip on every evidence photo (DESIGN UI14): server time, then "On site" or how far away it was taken.
export function EvidenceStamp({ takenAt, distanceM, long = false, style }: {
  takenAt: string; distanceM: number | null; long?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const time = when(takenAt);
  return (
    <View style={[styles.strip, long && styles.long, style]}>
      <Text style={[styles.time, long && styles.text]} numberOfLines={1}>{long ? t.serverTime(time) : time}</Text>
      {onSite(distanceM) ? (
        <View style={styles.ok}>
          <Check size={long ? 16 : 14} color={color.onPhotoOk} strokeWidth={2.6} aria-hidden />
          <Text style={[styles.okText, long && styles.text]}>{t.onSite}</Text>
        </View>
      ) : distanceM !== null ? (
        <Text style={[styles.far, long && styles.text]} numberOfLines={1}>{long ? t.far(distance(distanceM)) : t.farShort(distance(distanceM))}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { position: "absolute", left: 8, right: 8, bottom: 8, minHeight: 30, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, backgroundColor: color.onPhoto },
  long: { left: 10, right: 10, bottom: 10, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10 },
  time: { color: color.white, fontSize: 12, fontVariant: ["tabular-nums"], flexShrink: 1 },
  text: { fontSize: 13 },
  ok: { flexDirection: "row", alignItems: "center", gap: 3 },
  okText: { color: color.onPhotoOk, fontSize: 12, fontWeight: "700" },
  far: { color: color.onPhotoFar, fontSize: 12, fontWeight: "700" },
});
