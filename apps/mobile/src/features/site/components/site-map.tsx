import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View, type AccessibilityActionEvent } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  cancelAnimation, ReduceMotion, useAnimatedProps, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue,
  withDelay, withSpring, withTiming, type SharedValue,
} from "react-native-reanimated";
import Svg, { Circle, ClipPath, Defs, G, Line, Path } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";
import { EASE_OUT, EASE_OUT_FN } from "@/shared/components/motion";
import { SitePin, type usePinMotion } from "@/features/site/components/site-pin";
import { Bone } from "@/shared/components/skeleton";
import { clampTo, COLS, LIMIT_M, ROWS, stretch, TILE_DP, type Offset } from "@/features/site/utils/site-geo";
import { site as t } from "@/strings";
import { color, shadowThumb } from "@/theme";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedLine = Animated.createAnimatedComponent(Line);
const W = COLS * TILE_DP; // the ground: the places function's tiles, at one map pixel per dp
const H = ROWS * TILE_DP;
const CX = W / 2; // the map's centre, where the owner's address is
const CY = H / 2;
const AIM = 0.4; // the pin stands this far down the map, clear of the sheet below
// How far past the limit a drag still moves the pin, in dp.
// shortcut: at the east or west limit a held pin can show up to 35 dp past the map's edge on wide phones; a third tile column fixes it.
const GIVE = 40;
const SNAP = { duration: 400, dampingRatio: 0.8, reduceMotion: ReduceMotion.System } as const; // UI19 rule 4
const NUDGE_DP = 4; // a screen reader's nudge: about 5 m at this zoom
// The darker map outside the limit fades in under the ring's reveal.
const FADE_IN = { animationName: { from: { opacity: 0 }, to: { opacity: 1 } }, animationDuration: 500, animationTimingFunction: EASE_OUT };
const NUDGES = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] } as const;

// The site map: the ground moves under a pin that stays put, the way map apps place a point (DESIGN UI23).
// The owner's address sits at the centre inside a dashed limit. Dragging lifts the pin; past the limit the
// drag resists, and on release the map springs back to the edge carrying the finger's speed (rule 4).
// Everything runs on the UI thread; React hears only lift, drop and crossing the limit.
export function SiteMap({ tiles, label, x, y, limit, locked, pin, saved, showPin, centreLabel, me, onLift, onDrop, onPast, onFailed }: {
  tiles: string[]; // row by row
  label: string;
  x: SharedValue<number>; // the pin's offset from the centre, in dp
  y: SharedValue<number>;
  limit: number | null; // dp; null when there's no address to measure from
  locked: boolean; // read-only, or saved
  pin: ReturnType<typeof usePinMotion>;
  saved: boolean;
  showPin: boolean;
  centreLabel: { title: string; address: string | null } | null;
  me: Offset | null; // the phone's position, after "Use my location"
  onLift: () => void;
  onDrop: (at: Offset) => void;
  onPast: (past: boolean) => void;
  onFailed: () => void; // a tile didn't load, or isn't the square the scale assumes
}) {
  const reduced = useReducedMotion();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [past, setPast] = useState(false);
  const aim = { x: size.w / 2, y: size.h * AIM };
  const start = useSharedValue<Offset>({ x: 0, y: 0 });
  const isPast = useSharedValue(false);

  const pan = usePanGesture({
    maxPointers: 1,
    enabled: !locked,
    onActivate: () => {
      "worklet";
      cancelAnimation(x);
      cancelAnimation(y);
      start.set({ x: x.get(), y: y.get() });
      pin.raise();
      scheduleOnRN(onLift);
    },
    onUpdate: (e) => {
      "worklet";
      const raw = { x: start.get().x - e.translationX, y: start.get().y - e.translationY };
      const o = limit === null ? raw : stretch(raw, limit, GIVE);
      x.set(o.x);
      y.set(o.y);
      isPast.set(limit !== null && Math.hypot(raw.x, raw.y) > limit + 1);
    },
    onDeactivate: (e) => {
      "worklet";
      const here = { x: x.get(), y: y.get() };
      const to = limit === null ? here : clampTo(here, limit);
      if (to !== here) {
        // The map moves against the finger, so the pin's speed is the finger's, reversed.
        x.set(withSpring(to.x, { ...SNAP, velocity: -e.velocityX }));
        y.set(withSpring(to.y, { ...SNAP, velocity: -e.velocityY }));
      }
      isPast.set(false);
      pin.land();
      scheduleOnRN(onDrop, to);
    },
  });
  useAnimatedReaction(() => isPast.get(), (now, before) => {
    if (before !== null && now !== before) { scheduleOnRN(setPast, now); scheduleOnRN(onPast, now); }
  });

  const ground = useAnimatedStyle(() => ({
    transform: [{ translateX: aim.x - CX - x.get() }, { translateY: aim.y - CY - y.get() }],
  }));
  const tether = useAnimatedProps(() => ({ x2: CX + x.get(), y2: CY + y.get() }));

  // Rule 5: on opening, the limit is uncovered outwards from the owner's address by a growing circular mask.
  const r = limit ?? 0;
  const reveal = useSharedValue(reduced ? r + 40 : 0);
  useEffect(() => {
    if (!reduced) reveal.set(withDelay(150, withTiming(r + 40, { duration: 700, easing: EASE_OUT_FN })));
  }, [r, reduced, reveal]);
  const mask = useAnimatedProps(() => ({ r: reveal.get() }));

  // Screen readers can't drag a map, so they nudge the pin instead; the limit is a hard edge here.
  function nudge(e: AccessibilityActionEvent) {
    const [dx, dy] = NUDGES[e.nativeEvent.actionName as keyof typeof NUDGES] ?? [0, 0];
    const next = { x: x.get() + dx * NUDGE_DP, y: y.get() + dy * NUDGE_DP };
    const to = limit === null ? next : clampTo(next, limit);
    x.set(to.x);
    y.set(to.y);
    onDrop(to);
  }

  return (
    <GestureDetector gesture={pan}>
      <View
        style={styles.view}
        onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
        accessible
        accessibilityRole={locked ? "image" : "adjustable"}
        accessibilityLabel={label}
        accessibilityActions={locked ? undefined : (Object.keys(NUDGES) as (keyof typeof NUDGES)[]).map((name) => ({ name, label: t.nudge[name] }))}
        onAccessibilityAction={nudge}
      >
        <Animated.View style={[styles.ground, ground]}>
          {tiles.map((uri, i) => (
            // Drawn at its own size, never scaled: a tile of another shape would put every pin in the wrong place.
            <Image key={i} source={{ uri }} style={[styles.tile, { left: (i % COLS) * TILE_DP, top: Math.floor(i / COLS) * TILE_DP }]} transition={200} accessible={false}
              onLoad={(e) => { if (e.source.width !== e.source.height) onFailed(); }} onError={onFailed} />
          ))}
          {limit !== null && (
            <>
              <Animated.View style={[StyleSheet.absoluteFill, FADE_IN]}>
                <Svg width={W} height={H}>
                  <Path fillRule="evenodd" fill={color.mapOutside}
                    d={`M-${W} -${H}H${2 * W}V${2 * H}H-${W}Z M${CX - r} ${CY}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 -${2 * r} 0Z`} />
                </Svg>
              </Animated.View>
              <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
                <Defs>
                  <ClipPath id="reveal"><AnimatedCircle cx={CX} cy={CY} animatedProps={mask} /></ClipPath>
                </Defs>
                <G clipPath="url(#reveal)">
                  <Circle cx={CX} cy={CY} r={r} fill={past ? color.limitFillPast : color.limitFill}
                    stroke={past ? color.problem : color.limitLine} strokeWidth={2} strokeDasharray="6 6" />
                </G>
              </Svg>
              <View style={[styles.tag, { top: CY - r - 14 }]}>
                <Text style={[styles.tagText, past && styles.tagPast]}>{past ? t.limitTagPast(LIMIT_M) : t.limitTag(LIMIT_M)}</Text>
              </View>
            </>
          )}
          {showPin && (
            <Svg width={W} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
              <AnimatedLine x1={CX} y1={CY} animatedProps={tether} stroke={color.purple} strokeWidth={2} strokeDasharray="4 5" strokeLinecap="round" opacity={0.7} />
            </Svg>
          )}
          {centreLabel && (
            <>
              <View style={styles.owner} />
              <View style={styles.ownerTag}>
                <Text style={styles.ownerTitle}>{centreLabel.title}</Text>
                {centreLabel.address && <Text style={styles.ownerAddress} numberOfLines={1}>{centreLabel.address}</Text>}
              </View>
            </>
          )}
          {me && (
            <View style={[styles.me, { left: CX + me.x - 22, top: CY + me.y - 22 }]}>
              <View style={styles.meCore} />
            </View>
          )}
        </Animated.View>
        {showPin && size.w > 0 && (
          <View style={[styles.aim, { left: aim.x, top: aim.y }]}>
            <SitePin lift={pin.lift} ping={pin.ping} saved={saved} />
          </View>
        )}
      </View>
    </GestureDetector>
  );
}

// The map while its tiles download: blocks of ground with streets between them, and the pin where it will stand.
// Use inside a <Skeleton>.
export function SiteMapSkeleton() {
  return (
    <View style={styles.bones} pointerEvents="none">
      {[0, 1, 2].map((row) => (
        <View key={row} style={styles.boneRow}>
          <Bone h="100%" r={10} style={styles.block} />
          <Bone h="100%" r={10} style={styles.block} />
        </View>
      ))}
      <View style={[styles.aim, styles.boneAim]}><Bone w={28} h={28} r={14} style={styles.bonePin} /></View>
    </View>
  );
}

const styles = StyleSheet.create({
  bones: { ...StyleSheet.absoluteFill, padding: 14, gap: 14, backgroundColor: color.mapGround },
  boneRow: { flex: 1, flexDirection: "row", gap: 14 },
  block: { flex: 1 },
  boneAim: { left: "50%", top: `${AIM * 100}%` },
  bonePin: { position: "absolute", left: -14, top: -28, borderWidth: 3, borderColor: color.white },
  view: { ...StyleSheet.absoluteFill, overflow: "hidden", backgroundColor: color.mapGround },
  ground: { position: "absolute", left: 0, top: 0, width: W, height: H },
  tile: { position: "absolute", width: TILE_DP, height: TILE_DP },
  tag: { position: "absolute", left: CX, transform: [{ translateX: "-50%" }], minHeight: 28, justifyContent: "center", paddingHorizontal: 10,
    borderRadius: 14, backgroundColor: color.white, boxShadow: shadowThumb },
  tagText: { fontSize: 12, fontWeight: "700", color: color.purple },
  tagPast: { color: color.problem },
  owner: { position: "absolute", left: CX - 9, top: CY - 9, width: 18, height: 18, borderRadius: 9, backgroundColor: color.purple,
    borderWidth: 3, borderColor: color.white, boxShadow: shadowThumb },
  ownerTag: { position: "absolute", left: CX, top: CY + 16, maxWidth: 220, transform: [{ translateX: "-50%" }], paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 12, backgroundColor: color.white, boxShadow: shadowThumb, alignItems: "center" },
  ownerTitle: { fontSize: 12.5, fontWeight: "700", color: color.purple },
  ownerAddress: { fontSize: 11.5, color: color.cement, textAlign: "center" },
  me: { position: "absolute", width: 44, height: 44, borderRadius: 22, backgroundColor: color.meHalo, alignItems: "center", justifyContent: "center" },
  meCore: { width: 12, height: 12, borderRadius: 6, backgroundColor: color.ink, borderWidth: 2, borderColor: color.white },
  aim: { position: "absolute", width: 0, height: 0 },
});
