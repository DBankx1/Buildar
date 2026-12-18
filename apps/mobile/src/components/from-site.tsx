import { Image } from "expo-image";
import { ChevronRight, MapPin } from "lucide-react-native";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  interpolate, interpolateColor, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, type SharedValue,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { EASE_OUT, Press } from "@/components/motion";
import { StageIcon } from "@/components/stage-icon";
import { UploadVeil } from "@/components/upload-veil";
import type { Photo } from "@/lib/dashboard";
import { clock, day, distance, onSite } from "@/lib/progress";
import { dash, sitePhotos as t } from "@/strings";
import { cardFade, color, shadow } from "@/theme";

const PAD = 20;
const GAP = 12;
const CAM_W = 108;
const CARD_W = 200;
const CARD_H = 264;
const STEP = CARD_W + GAP;
const FIRST = CAM_W + GAP; // where the first photo starts, after the camera tile
const SHADOW_ROOM = 32; // the card shadow reaches ~30 px down; the row must not clip it into a hard edge
const RING_PULSE = {
  animationName: { "0%": { opacity: 0 }, "30%": { opacity: 1 }, "100%": { opacity: 0 } },
  animationDuration: 900, animationDelay: 350, animationTimingFunction: EASE_OUT, animationFillMode: "both" as const,
};
const LAND_IN = {
  animationName: { from: { opacity: 0, transform: [{ translateX: 24 }] }, to: { opacity: 1, transform: [{ translateX: 0 }] } },
  animationDuration: 500, animationTimingFunction: EASE_OUT, animationFillMode: "backwards" as const,
};
const played = new Set<string>(); // projects whose row already played its opening this session (UI19 rule 7)

// Photos on Overview (DESIGN UI25): a camera tile, then the photos: the stage being built first, then earlier stages,
// then photos for no stage.
// The photo in front is full size; the ones waiting behind it sit a touch smaller and paler and come forward as
// you swipe (rule 6), each picture drifting a little in its frame. All of it runs on the UI thread from the scroll.
export function FromSite({ projectId, photos, uploading, stage, canTake, landed, onTake, onSeeAll, onRetry }: {
  projectId: string;
  photos: Photo[]; // in row order (rowOrder), this session's uploads among them
  uploading: Map<string, "posting" | "failed">; // photos still going up, by id
  stage: { name: string; position: number } | null; // the stage being built, which a new photo is for
  canTake: boolean;
  landed: string | null; // a photo just posted from here: it lands with a pulse
  onTake: () => void;
  onSeeAll: () => void;
  onRetry: (id: string) => void;
}) {
  const reduced = useReducedMotion();
  const [intro] = useState(() => !reduced && !played.has(projectId));
  useEffect(() => { played.add(projectId); }, [projectId]);
  const x = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => { x.set(e.contentOffset.x); });

  const empty = photos.length === 0;
  const more = !empty; // the row ends with "See all"; no count, so Overview loads nothing extra for it
  const slots = photos.length + (more ? 1 : 0);
  const first = canTake ? FIRST : 0;
  // A stop for each photo coming to the front; with the camera tile, one more before them that shows it.
  const snaps = [...(canTake ? [0] : []), ...Array.from({ length: Math.max(slots - 1, canTake ? 0 : 1) }, (_, i) => first + i * STEP)];

  return (
    <View>
      <View style={styles.head}>
        <Text style={styles.title} accessibilityRole="header">{dash.fromSite}</Text>
        {!empty && (
          <Press onPress={onSeeAll} accessibilityRole="button" accessibilityLabel={t.seeAllA11y} style={styles.see} hitSlop={8}>
            <Text style={styles.seeText}>{t.seeAll}</Text>
            <ChevronRight size={18} color={color.purple} strokeWidth={2.4} aria-hidden />
          </Press>
        )}
      </View>
      <Animated.ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToOffsets={snaps}
        decelerationRate="fast"
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={styles.scroll}
        contentContainerStyle={styles.rail}
      >
        {canTake && <CameraTile latest={photos[0]?.url ?? null} stage={stage?.name ?? ""} intro={intro} onPress={onTake} />}
        {empty ? (
          <>
            <EmptyWall intro={intro} />
            <View style={styles.ghost} aria-hidden />
          </>
        ) : (
          <>
            {photos.map((p, i) => (
              <SiteShot key={p.id} photo={p} index={i} x={x} intro={intro} landed={p.id === landed} offset={first}
                upload={uploading.get(p.id)} onPress={uploading.get(p.id) === "failed" ? () => onRetry(p.id) : onSeeAll} />
            ))}
            {more && <AllTile thumbs={photos.slice(-2).map((p) => p.url)} intro={intro} index={photos.length} onPress={onSeeAll} />}
          </>
        )}
      </Animated.ScrollView>
      {slots > 1 && <Pager count={slots} x={x} offset={first} />}
    </View>
  );
}

// Rule 5: on the row's first showing, a cover the colour of the ground wipes off each frame, left to right.
function Unmask({ order, intro }: { order: number; intro: boolean }) {
  if (!intro) return null;
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.cover, {
      animationName: { from: { transform: [{ translateX: "0%" }] }, to: { transform: [{ translateX: "101%" }] } },
      animationDuration: 520, animationDelay: 120 + order * 60, animationTimingFunction: EASE_OUT, animationFillMode: "both",
    }]} />
  );
}

// A viewfinder held up to the site: the latest photo out of focus, four corners and a shutter.
function CameraTile({ latest, stage, intro, onPress }: { latest: string | null; stage: string; intro: boolean; onPress: () => void }) {
  return (
    <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={t.takeA11y(stage)} style={[styles.slot, styles.cam]}>
      {latest && <Image source={latest} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={18} aria-hidden />}
      <View style={[StyleSheet.absoluteFill, latest ? styles.camTint : styles.camBlank]} />
      {(["tl", "tr", "bl", "br"] as const).map((c) => <Corner key={c} at={c} intro={intro} />)}
      <View style={styles.shutter}><View style={styles.shutterDot} /></View>
      <Text style={styles.camLabel} maxFontSizeMultiplier={1.3}>{t.take}</Text>
      <Unmask order={0} intro={intro} />
    </Press>
  );
}

// The corners close on the subject once, as the row first shows: a camera finding focus.
function Corner({ at, intro }: { at: "tl" | "tr" | "bl" | "br"; intro: boolean }) {
  const dx = at.endsWith("l") ? -7 : 7;
  const dy = at.startsWith("t") ? -7 : 7;
  return (
    <Animated.View style={[styles.corner, styles[at], intro && {
      animationName: { from: { transform: [{ translateX: dx }, { translateY: dy }] }, to: { transform: [{ translateX: 0 }, { translateY: 0 }] } },
      animationDuration: 700, animationDelay: 420, animationTimingFunction: EASE_OUT, animationFillMode: "both",
    }]} />
  );
}

function SiteShot({ photo, index, x, intro, landed, offset, upload, onPress }: {
  photo: Photo; index: number; x: SharedValue<number>; intro: boolean; landed: boolean; offset: number;
  upload?: "posting" | "failed"; onPress: () => void;
}) {
  const reduced = useReducedMotion();
  const left = PAD + offset + index * STEP;
  // How far behind the front this photo sits, in photos: 0 at the front. The front moves to the edge once the camera tile scrolls away.
  const behind = (now: number) => {
    "worklet";
    const front = PAD + interpolate(now, [0, offset || 1], [offset, 0], "clamp");
    return (left - now - front) / STEP;
  };
  const back = useAnimatedStyle(() => {
    if (reduced) return {};
    const ahead = Math.min(Math.max(behind(x.get()) - 0.6, 0), 1);
    return { transform: [{ scale: 1 - ahead * 0.07 }] };
  });
  const dim = useAnimatedStyle(() => ({ opacity: reduced ? 0 : Math.min(Math.max(behind(x.get()) - 0.6, 0), 1) * 0.28 }));
  const drift = useAnimatedStyle(() => ({
    transform: [{ translateX: reduced ? 0 : Math.min(Math.max(-behind(x.get()) * 8, -12), 12) }],
  }));
  const time = clock(photo.takenAt);
  const far = onSite(photo.distanceM) || photo.distanceM === null ? "" : distance(photo.distanceM);
  return (
    <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={t.photoA11y(day(photo.takenAt), time, photo.stage?.name ?? "", far)}>
      <Animated.View style={[styles.slot, styles.shot, back, landed && !reduced && LAND_IN]}>
        <Animated.View style={[styles.drift, drift]}>
          <Image source={photo.url} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} aria-hidden />
        </Animated.View>
        <View style={[StyleSheet.absoluteFill, styles.fade]} />
        {photo.stage && (
          <View style={styles.chip}>
            <StageIcon position={photo.stage.position} size={15} color={color.white} />
            <Text style={styles.chipText} numberOfLines={1} maxFontSizeMultiplier={1.3}>{photo.stage.name}</Text>
          </View>
        )}
        <View style={styles.stamp}>
          <Text style={styles.day} numberOfLines={1} maxFontSizeMultiplier={1.3}>{day(photo.takenAt)}</Text>
          <View style={styles.row}>
            <MapPin size={13} color={far ? color.onPhotoFar : color.onPhotoOk} strokeWidth={2.4} aria-hidden />
            <Text style={[styles.onSite, far ? styles.far : null]} maxFontSizeMultiplier={1.3}>{far ? t.farAt(time, far) : t.onSiteAt(time)}</Text>
          </View>
        </View>
        {upload && <UploadVeil state={upload} radius={24} />}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dim, dim]} />
        {/* Rule 1: a photo just posted from here lands with a white ring that pulses out once. */}
        {landed && <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.ring, RING_PULSE]} />}
        <Unmask order={index + 1} intro={intro} />
      </Animated.View>
    </Press>
  );
}

// The end of the row: the rest of the photos are on the Site photos page.
function AllTile({ thumbs, intro, index, onPress }: { thumbs: string[]; intro: boolean; index: number; onPress: () => void }) {
  return (
    <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={t.seeAllA11y} style={[styles.slot, styles.all]}>
      <View style={styles.stack} aria-hidden>
        {thumbs.map((u, i) => (
          <View key={u} style={[styles.stackImg, i === 0 ? styles.stackA : styles.stackB]}><Image source={u} style={StyleSheet.absoluteFill} contentFit="cover" /></View>
        ))}
      </View>
      <Text style={styles.allText}>{t.seeAll}</Text>
      <Unmask order={index + 1} intro={intro} />
    </Press>
  );
}

// No photos yet: a wall going up course by course, the roof still a dashed line for the work to come.
const COURSES = 5;
function EmptyWall({ intro }: { intro: boolean }) {
  const rise = (i: number) => intro ? {
    animationName: { from: { opacity: 0, transform: [{ translateY: -10 }] }, to: { opacity: 1, transform: [{ translateY: 0 }] } },
    animationDuration: 450, animationDelay: 300 + i * 120, animationTimingFunction: EASE_OUT, animationFillMode: "both" as const,
  } : undefined;
  return (
    <View style={[styles.slot, styles.empty]}>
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

// Where you are in the row: the photo in front is a purple pill, the rest dots. The pill stretches out of one dot and
// into the next as you swipe, tied to the finger (spatial consistency), and dots shrink towards the ends so it's plain
// there are more. Each dot is absolute and childless, so growing its width moves no one else's layout.
const DOT = 7;
const PILL = 22;
const DOT_GAP = 7;
// How wide dot i is when the row stands at `at` (in photos): a full pill in front, sharing the stretch while between two.
const widthAt = (i: number, at: number) => {
  "worklet";
  return DOT + (PILL - DOT) * Math.max(0, 1 - Math.abs(i - at));
};

function Pager({ count, x, offset }: { count: number; x: SharedValue<number>; offset: number }) {
  return (
    <View style={[styles.pager, { width: count * DOT + (count - 1) * DOT_GAP + PILL - DOT }]} aria-hidden>
      {Array.from({ length: count }, (_, i) => <Dot key={i} index={i} count={count} x={x} offset={offset} />)}
    </View>
  );
}

function Dot({ index, count, x, offset }: { index: number; count: number; x: SharedValue<number>; offset: number }) {
  const style = useAnimatedStyle(() => {
    const at = Math.min(Math.max(0, (x.get() - offset) / STEP), count - 1);
    let left = 0;
    for (let j = 0; j < index; j++) left += widthAt(j, at) + DOT_GAP;
    const far = Math.abs(index - at);
    const shrink = count > 5 ? interpolate(far, [1, 2, 3], [1, 0.55, 0], "clamp") : 1;
    return {
      left,
      width: widthAt(index, at),
      backgroundColor: interpolateColor(Math.min(far, 1), [0, 1], [color.purple, color.blockLine]),
      transform: [{ scale: shrink }],
    };
  });
  return <Animated.View style={[styles.dot, style]} />;
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: 22, paddingRight: 12, paddingTop: 24, paddingBottom: 6 },
  title: { fontSize: 17, fontWeight: "700", color: color.ink },
  see: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 2, paddingHorizontal: 10 },
  seeText: { fontSize: 15, fontWeight: "700", color: color.purple },
  rail: { paddingHorizontal: PAD, gap: GAP, paddingTop: 4, paddingBottom: SHADOW_ROOM },
  scroll: { marginBottom: 10 - SHADOW_ROOM },
  slot: { height: CARD_H, borderRadius: 24, overflow: "hidden" },
  cover: { backgroundColor: color.ground },

  cam: { width: CAM_W, backgroundColor: color.purple, boxShadow: shadow },
  camTint: { backgroundColor: color.viewfinder },
  camBlank: { backgroundColor: color.purple },
  corner: { position: "absolute", width: 18, height: 18, borderColor: color.white },
  tl: { top: 14, left: 14, borderTopWidth: 2.5, borderLeftWidth: 2.5, borderTopLeftRadius: 6 },
  tr: { top: 14, right: 14, borderTopWidth: 2.5, borderRightWidth: 2.5, borderTopRightRadius: 6 },
  bl: { bottom: 14, left: 14, borderBottomWidth: 2.5, borderLeftWidth: 2.5, borderBottomLeftRadius: 6 },
  br: { bottom: 14, right: 14, borderBottomWidth: 2.5, borderRightWidth: 2.5, borderBottomRightRadius: 6 },
  shutter: { position: "absolute", top: "42%", alignSelf: "center", marginTop: -29, width: 58, height: 58, borderRadius: 29, borderWidth: 3,
    borderColor: color.white, alignItems: "center", justifyContent: "center" },
  shutterDot: { width: 44, height: 44, borderRadius: 22, backgroundColor: color.white },
  camLabel: { position: "absolute", left: 12, right: 12, bottom: 34, textAlign: "center", color: color.white, fontSize: 14, fontWeight: "700", lineHeight: 18 },

  shot: { width: CARD_W, backgroundColor: color.placeholder, boxShadow: shadow, transformOrigin: "left center" },
  drift: { position: "absolute", top: 0, bottom: 0, left: -12, right: -12 },
  fade: { experimental_backgroundImage: cardFade },
  dim: { backgroundColor: color.ground },
  chip: { position: "absolute", top: 10, left: 10, maxWidth: CARD_W - 20, minHeight: 30, flexDirection: "row", alignItems: "center", gap: 6,
    paddingLeft: 8, paddingRight: 11, paddingVertical: 4, borderRadius: 15, backgroundColor: color.onPhoto, borderWidth: 1, borderColor: color.onPhotoLine },
  chipText: { flexShrink: 1, color: color.white, fontSize: 12.5, fontWeight: "700" },
  stamp: { position: "absolute", left: 14, right: 14, bottom: 12 },
  day: { color: color.white, fontSize: 17, fontWeight: "700", letterSpacing: -0.2 },
  row: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  onSite: { color: color.onPhotoOk, fontSize: 12.5, fontWeight: "600", fontVariant: ["tabular-nums"] },
  far: { color: color.onPhotoFar },
  ring: { borderRadius: 24, borderWidth: 4, borderColor: color.white },

  all: { width: 132, alignItems: "center", justifyContent: "center", gap: 12, padding: 12, borderWidth: 1.5, borderStyle: "dashed",
    borderColor: color.blockLine, backgroundColor: color.glass },
  stack: { width: 64, height: 64 },
  stackImg: { position: "absolute", width: 52, height: 52, borderRadius: 12, borderWidth: 2, borderColor: color.white, overflow: "hidden" },
  stackA: { left: 0, top: 10, transform: [{ rotate: "-8deg" }] },
  stackB: { left: 12, top: 2, transform: [{ rotate: "6deg" }] },
  allText: { fontSize: 15, fontWeight: "700", color: color.purple, textAlign: "center" },

  empty: { width: 236, padding: 16, paddingTop: 18, borderWidth: 1.5, borderStyle: "dashed", borderColor: color.blockLine, backgroundColor: color.glass },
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
  ghost: { width: CARD_W, height: CARD_H, borderRadius: 24, borderWidth: 1.5, borderStyle: "dashed", borderColor: color.blockLine, opacity: 0.5 },

  pager: { alignSelf: "center", height: 14 },
  dot: { position: "absolute", top: (14 - DOT) / 2, height: DOT, borderRadius: DOT / 2 },
});
