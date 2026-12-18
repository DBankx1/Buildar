import * as Haptics from "expo-haptics";
import { ArrowDownWideNarrow, MapPin, MapPinOff, type LucideIcon } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import type { PhotoView } from "@/features/photos/utils/photo-view";
import { Crossfade, EASE_OUT, Press } from "@/shared/components/motion";
import { sitePhotos as t } from "@/strings";
import { color, shadow } from "@/theme";

const MOVE = { transitionDuration: 300, transitionTimingFunction: EASE_OUT } as const;

// The bar over Site photos: arrange by stage or by day, newest or oldest first, and where the photos were taken.
// Each change ticks once (a selection haptic) and the grid below glides to its new order.
export function PhotoFilters({ view, counts, onChange }: {
  view: PhotoView; counts: { all: number; on: number; off: number }; onChange: (next: PhotoView) => void;
}) {
  const set = (next: Partial<PhotoView>) => { Haptics.selectionAsync(); onChange({ ...view, ...next }); };
  const newest = view.order === "new";
  return (
    <View style={styles.bar}>
      <View style={styles.row}>
        <View style={styles.seg} accessibilityRole="radiogroup" accessibilityLabel={t.arrange}>
          <View style={styles.track} pointerEvents="none">
            {/* The white thumb slides under the chosen side. */}
            <Animated.View style={[styles.thumb, { transform: [{ translateX: view.by === "date" ? "100%" : "0%" }], transitionProperty: "transform", ...MOVE }]} />
          </View>
          {(["stage", "date"] as const).map((by) => {
            const on = view.by === by;
            return (
              // Each side fills its half, so the thumb lines up with it and the whole half answers a tap.
              <View key={by} style={styles.half}>
                <Press onPress={() => !on && set({ by })} accessibilityRole="radio" accessibilityState={{ checked: on }} style={styles.segItem}>
                  <Animated.Text style={[styles.segText, { color: on ? color.purple : color.cement, transitionProperty: "color", ...MOVE }]}>
                    {by === "stage" ? t.byStage : t.byDate}
                  </Animated.Text>
                </Press>
              </View>
            );
          })}
        </View>
        <Press onPress={() => set({ order: newest ? "old" : "new" })} accessibilityRole="button" accessibilityLabel={t.sortA11y(newest)} style={styles.sort}>
          {/* The arrow turns over and the word crossfades (rule 3). */}
          <Animated.View style={{ transform: [{ scaleY: newest ? 1 : -1 }], transitionProperty: "transform", ...MOVE }}>
            <ArrowDownWideNarrow size={18} color={color.purple} strokeWidth={2.3} aria-hidden />
          </Animated.View>
          <Crossfade active={view.order} style={styles.sortLabel} from={0.85} items={{
            new: <Text style={styles.sortText}>{t.newest}</Text>,
            old: <Text style={styles.sortText}>{t.oldest}</Text>,
          }} />
        </Press>
      </View>
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t.where}>
        <WhereChip label={t.all} count={counts.all} on={view.where === "all"} onPress={() => set({ where: "all" })} />
        <WhereChip label={t.onSite} count={counts.on} Icon={MapPin} on={view.where === "on"} onPress={() => set({ where: "on" })} />
        <WhereChip label={t.offSite} count={counts.off} Icon={MapPinOff} on={view.where === "off"} onPress={() => set({ where: "off" })} />
      </View>
    </View>
  );
}

function WhereChip({ label, count, Icon, on, onPress }: { label: string; count: number; Icon?: LucideIcon; on: boolean; onPress: () => void }) {
  const ink = on ? color.white : color.ink;
  return (
    <Press onPress={() => !on && onPress()} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${label}, ${t.count(count)}`}
      hitSlop={{ top: 4, bottom: 4 }} style={[styles.chip, { backgroundColor: on ? color.purple : color.glass, borderColor: on ? color.purple : color.pill,
        transitionProperty: ["backgroundColor", "borderColor"], transitionDuration: 180, transitionTimingFunction: EASE_OUT }]}>
      {Icon && <Icon size={15} color={ink} strokeWidth={2.3} aria-hidden />}
      <Text style={[styles.chipText, { color: ink }]}>{label}</Text>
      <Text style={[styles.count, { color: on ? color.onPurpleMuted : color.cement }]}>{count}</Text>
    </Press>
  );
}

const styles = StyleSheet.create({
  bar: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 12, backgroundColor: color.bar },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  seg: { flex: 1, minHeight: 48, flexDirection: "row", borderRadius: 24, backgroundColor: color.blockEmpty },
  track: { position: "absolute", top: 4, bottom: 4, left: 4, right: 4 },
  thumb: { width: "50%", height: "100%", borderRadius: 20, backgroundColor: color.white, boxShadow: shadow },
  half: { flex: 1 },
  segItem: { minHeight: 48, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
  segText: { fontSize: 14, fontWeight: "700" },
  sort: { minHeight: 48, minWidth: 48, flexDirection: "row", alignItems: "center", gap: 6, paddingLeft: 12, paddingRight: 14, borderRadius: 24,
    backgroundColor: color.white, boxShadow: shadow },
  sortLabel: { width: 54, height: 22 },
  sortText: { fontSize: 14, fontWeight: "700", color: color.purple },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  chip: { minHeight: 40, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1 },
  chipText: { fontSize: 14, fontWeight: "600" },
  count: { fontSize: 12.5, fontWeight: "700", fontVariant: ["tabular-nums"] },
});
