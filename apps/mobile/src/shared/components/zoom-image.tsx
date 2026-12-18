import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import {
  GestureDetector, useExclusiveGestures, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture,
} from "react-native-gesture-handler";
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { EASE_OUT_FN } from "@/shared/components/motion";
import { signedImage } from "@/shared/utils/signed-image";

const MAX = 4;
const PULL = 0.35; // how far past the edge a drag still moves: rubber-band resistance (UI19 rule 4)
const SNAP = { duration: 400, dampingRatio: 0.8, reduceMotion: ReduceMotion.System } as const;
const TAP_ZOOM = { duration: 300, easing: EASE_OUT_FN, reduceMotion: ReduceMotion.System } as const;

// A photo of a paper you can pinch, double-tap and drag. Everything runs on the UI thread; a drag past
// the edge resists, and on release the photo springs back inside, carrying the finger's speed.
// A single tap goes to `onTap` (the viewer hides its controls).
// shortcut: bounds assume the photo fills the frame; a letterboxed photo can be dragged into its own margin. Measure the image if that bothers people.
// `preview` is a smaller copy already in the cache: it shows at once while the full image loads.
export function ZoomImage({ uri, preview, label, onTap }: { uri: string; preview?: string; label: string; onTap: () => void }) {
  const w = useSharedValue(0);
  const h = useSharedValue(0);
  const scale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const from = useSharedValue({ scale: 1, x: 0, y: 0, fx: 0, fy: 0 });
  const speed = useSharedValue({ x: 0, y: 0 });

  const rubber = (v: number, max: number) => {
    "worklet";
    const over = Math.abs(v) - max;
    return over > 0 ? Math.sign(v) * (max + over * PULL) : v;
  };
  const settle = () => {
    "worklet";
    const s = Math.min(MAX, Math.max(1, scale.get()));
    const mx = (w.get() * (s - 1)) / 2;
    const my = (h.get() * (s - 1)) / 2;
    scale.set(withSpring(s, { ...SNAP, dampingRatio: 1 }));
    x.set(withSpring(Math.min(mx, Math.max(-mx, x.get())), { ...SNAP, velocity: speed.get().x }));
    y.set(withSpring(Math.min(my, Math.max(-my, y.get())), { ...SNAP, velocity: speed.get().y }));
    speed.set({ x: 0, y: 0 });
  };

  const pinch = usePinchGesture({
    onActivate: (e) => {
      "worklet";
      from.set({ scale: scale.get(), x: x.get(), y: y.get(), fx: e.focalX - w.get() / 2, fy: e.focalY - h.get() / 2 });
    },
    onUpdate: (e) => {
      "worklet";
      const f = from.get();
      const raw = f.scale * e.scale;
      const s = raw < 1 ? 1 - (1 - raw) * PULL : raw > MAX ? MAX + (raw - MAX) * PULL : raw;
      // Keep the point under the fingers still while the photo grows around it.
      x.set(f.fx - ((f.fx - f.x) * s) / f.scale);
      y.set(f.fy - ((f.fy - f.y) * s) / f.scale);
      scale.set(s);
    },
    onDeactivate: () => { "worklet"; settle(); },
  });

  const pan = usePanGesture({
    maxPointers: 1,
    onActivate: () => { "worklet"; from.set({ ...from.get(), x: x.get(), y: y.get() }); },
    onUpdate: (e) => {
      "worklet";
      const s = scale.get();
      x.set(rubber(from.get().x + e.translationX, (w.get() * (s - 1)) / 2));
      y.set(rubber(from.get().y + e.translationY, (h.get() * (s - 1)) / 2));
      speed.set({ x: e.velocityX, y: e.velocityY });
    },
    onDeactivate: () => { "worklet"; settle(); },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onDeactivate: (e) => {
      "worklet";
      if (scale.get() > 1.05) {
        scale.set(withTiming(1, TAP_ZOOM));
        x.set(withTiming(0, TAP_ZOOM));
        y.set(withTiming(0, TAP_ZOOM));
        return;
      }
      const s = 2.5;
      const mx = (w.get() * (s - 1)) / 2;
      const my = (h.get() * (s - 1)) / 2;
      const px = e.x - w.get() / 2;
      const py = e.y - h.get() / 2;
      scale.set(withTiming(s, TAP_ZOOM));
      x.set(withTiming(Math.min(mx, Math.max(-mx, -px * (s - 1))), TAP_ZOOM));
      y.set(withTiming(Math.min(my, Math.max(-my, -py * (s - 1))), TAP_ZOOM));
    },
  });
  const tap = useTapGesture({ onDeactivate: (e) => { "worklet"; if (!e.canceled) scheduleOnRN(onTap); } });

  const gestures = useSimultaneousGestures(pinch, pan, useExclusiveGestures(doubleTap, tap));
  const moved = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }] }));

  return (
    <GestureDetector gesture={gestures}>
      <View style={styles.stage} onLayout={(e) => { w.set(e.nativeEvent.layout.width); h.set(e.nativeEvent.layout.height); }}>
        <Animated.View style={[styles.fill, moved]}>
          <Image source={signedImage(uri)} placeholder={preview ? signedImage(preview) : undefined} placeholderContentFit="contain"
            style={styles.fill} contentFit="contain" accessibilityLabel={label} transition={200} />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, overflow: "hidden" },
  fill: { flex: 1 },
});
