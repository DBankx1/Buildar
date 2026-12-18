import * as Haptics from "expo-haptics";
import { Check, type LucideIcon } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";
import { Crossfade, EASE_OUT_FN, Press, Pulse } from "@/shared/components/motion";
import { hold as t } from "@/strings";
import { card, color } from "@/theme";

const TONES = {
  danger: color.problem,
  primary: color.purple,
  approve: color.approved,
} as const;

const RING = 30;
const R = 13;
const AROUND = 2 * Math.PI * R;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// For actions that are hard to undo: hold until the colour fills the button, let go early and it drains.
// The filled half is a second copy of the face, revealed through a moving clip (UI19 rule 5), while a ring
// closes around the icon as the timer. The label crossfades to "Keep holding", the icon to a tick when it
// takes (rule 3), and the button pulses once (rule 1). Screen readers activate it with a double tap.
export function HoldButton({ label, holdingLabel = t.keepHolding, doneLabel = t.done, Icon, onConfirm, tone = "danger", duration = 1200 }: {
  label: string;
  holdingLabel?: string;
  doneLabel?: string;
  Icon?: LucideIcon;
  onConfirm: () => void;
  tone?: keyof typeof TONES;
  duration?: number;
}) {
  const ink = TONES[tone];
  const width = useSharedValue(0);
  const progress = useSharedValue(0);
  const [holding, setHolding] = useState(false);
  const [done, setDone] = useState(false);

  const confirm = () => {
    setDone(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onConfirm();
  };
  const start = () => {
    setHolding(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    // Linear: the fill is a timer, and it resumes from wherever a drain left it.
    progress.set(withTiming(1, { duration: duration * (1 - progress.get()), easing: Easing.linear }, (finished) => {
      if (finished) scheduleOnRN(confirm);
    }));
  };
  const stop = () => {
    setHolding(false);
    if (progress.get() < 1) progress.set(withTiming(0, { duration: 280, easing: EASE_OUT_FN }));
  };

  const clip = useAnimatedStyle(() => ({ transform: [{ translateX: (progress.get() - 1) * width.get() }] }));
  const counter = useAnimatedStyle(() => ({ width: width.get(), transform: [{ translateX: (1 - progress.get()) * width.get() }] }));
  const ring = useAnimatedProps(() => ({ strokeDashoffset: AROUND * (1 - progress.get()) }));

  const state = done ? "done" : holding ? "holding" : "idle";
  const face = (on: boolean) => {
    const fg = on ? color.white : ink;
    return (
      <View style={styles.face}>
        {Icon && (
          <View style={styles.ring}>
            <Svg width={RING} height={RING} style={styles.svg}>
              <Circle cx={RING / 2} cy={RING / 2} r={R} stroke={fg} strokeOpacity={0.2} strokeWidth={2.5} fill="none" />
              <AnimatedCircle cx={RING / 2} cy={RING / 2} r={R} stroke={fg} strokeWidth={2.5} fill="none"
                strokeLinecap="round" strokeDasharray={AROUND} animatedProps={ring} />
            </Svg>
            <Crossfade active={done ? "tick" : "icon"} style={StyleSheet.absoluteFill} items={{
              icon: <Icon size={16} color={fg} strokeWidth={2.4} aria-hidden />,
              tick: <Check size={17} color={fg} strokeWidth={2.8} aria-hidden />,
            }} />
          </View>
        )}
        <Crossfade active={state} style={styles.labels} from={0.9} items={{
          idle: <Text style={[styles.label, { color: fg }]} numberOfLines={1}>{label}</Text>,
          holding: <Text style={[styles.label, { color: fg }]} numberOfLines={1}>{holdingLabel}</Text>,
          done: <Text style={[styles.label, { color: fg }]} numberOfLines={1}>{doneLabel}</Text>,
        }} />
      </View>
    );
  };

  return (
    <Pulse when={done} style={styles.pulse}>
      <Press
        onPressIn={start}
        onPressOut={stop}
        disabled={done}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={t.hint}
        accessibilityState={{ disabled: done, busy: done }}
        accessibilityActions={[{ name: "activate" }]}
        onAccessibilityAction={(e) => e.nativeEvent.actionName === "activate" && confirm()}
        style={[card, styles.button, { borderColor: ink }]}
      >
        <View style={styles.clipBox} onLayout={(e) => width.set(e.nativeEvent.layout.width)}>
          {face(false)}
          <Animated.View style={[StyleSheet.absoluteFill, styles.clipBox, clip]} aria-hidden>
            <Animated.View style={[styles.filled, { backgroundColor: ink }, counter]}>{face(true)}</Animated.View>
          </Animated.View>
        </View>
      </Press>
    </Pulse>
  );
}

const styles = StyleSheet.create({
  pulse: { borderRadius: 20 },
  button: { borderRadius: 20, padding: 0, overflow: "hidden", borderWidth: 2, backgroundColor: color.white },
  clipBox: { overflow: "hidden", borderRadius: 18 },
  face: { minHeight: 60, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16 },
  ring: { width: RING, height: RING },
  svg: { transform: [{ rotate: "-90deg" }] }, // the ring starts closing at twelve o'clock
  filled: { position: "absolute", top: 0, bottom: 0, left: 0 },
  labels: { flex: 1, minHeight: 22 },
  label: { width: "100%", fontSize: 16, fontWeight: "700" },
});
