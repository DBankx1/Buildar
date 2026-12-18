import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import Animated from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { EASE_OUT } from "@/shared/components/motion";
import { sitePhotos as t } from "@/strings";
import { color } from "@/theme";

// No photos yet: a wall going up course by course, the roof still a dashed line for the work to come.
const COURSES = 5;
export function EmptyWall({ intro, style }: { intro: boolean; style: StyleProp<ViewStyle> }) {
  const rise = (i: number) => intro ? {
    animationName: { from: { opacity: 0, transform: [{ translateY: -10 }] }, to: { opacity: 1, transform: [{ translateY: 0 }] } },
    animationDuration: 450, animationDelay: 300 + i * 120, animationTimingFunction: EASE_OUT, animationFillMode: "both" as const,
  } : undefined;
  return (
    <View style={[style, styles.card]}>
      <View style={styles.drawing} aria-hidden>
        <Animated.View style={[styles.roof, rise(COURSES + 1)]}>
          <Svg width="100%" height="100%" viewBox="0 0 200 46" preserveAspectRatio="none">
            <Path d="M6 44 L100 4 L194 44" stroke={color.blockLine} strokeWidth={2} fill="none" strokeDasharray="5 6" strokeLinecap="round" />
          </Svg>
        </Animated.View>
        <View style={styles.wall}>
          {Array.from({ length: COURSES }, (_, r) => COURSES - 1 - r).map((r) => (
            <Animated.View key={r} style={[styles.course, rise(r)]}>
              {r % 2 === 1 && <View style={[styles.block, styles.half]} />}
              {Array.from({ length: 6 }, (_, b) => (r < 4 && (b === 2 || b === 3) ? <View key={b} style={styles.door} /> : (
                <View key={b} style={[styles.block, { opacity: 0.55 + r * 0.1 }]} />
              )))}
              {r % 2 === 0 && <View style={[styles.block, styles.half]} />}
            </Animated.View>
          ))}
        </View>
        <Animated.View style={[styles.ground, intro && {
          animationName: { from: { transform: [{ scaleX: 0 }] }, to: { transform: [{ scaleX: 1 }] } },
          animationDuration: 600, animationDelay: 120, animationTimingFunction: EASE_OUT, animationFillMode: "both",
        }]} />
      </View>
      <Text style={styles.emptyTitle}>{t.emptyTitle}</Text>
      <Text style={styles.emptyBody}>{t.emptyBody}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, paddingTop: 18 },
  drawing: { height: 136, justifyContent: "flex-end" },
  roof: { height: 46, marginHorizontal: 0, marginBottom: 6 },
  wall: { gap: 3, paddingHorizontal: 10 },
  course: { flexDirection: "row", gap: 3, height: 13 },
  block: { flex: 2, borderRadius: 2.5, backgroundColor: color.blockEmpty, borderWidth: 1, borderColor: color.blockLine },
  half: { flex: 1 },
  door: { flex: 2 },
  ground: { height: 2, borderRadius: 1, backgroundColor: color.blockLine, marginTop: 3, transformOrigin: "left center" },
  emptyTitle: { marginTop: "auto", fontSize: 16, fontWeight: "700", color: color.ink },
  emptyBody: { marginTop: 4, fontSize: 13.5, lineHeight: 19, color: color.cement },
});
