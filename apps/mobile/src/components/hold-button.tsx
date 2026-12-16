import type { LucideIcon } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { EASE_OUT_FN, Press, Pulse } from "@/components/motion";
import { hold as t } from "@/strings";
import { card, color } from "@/theme";

const TONES = {
  danger: { ink: color.problem, fill: color.problem },
  primary: { ink: color.purple, fill: color.purple },
} as const;

// For actions that are hard to undo: hold until the colour fills the button, let go early and it drains.
// The filled half is a second copy of the face, revealed through a moving clip (UI19 rule 5);
// a pulse confirms it took (rule 1). Screen readers activate it with a double tap, already deliberate.
export function HoldButton({ label, holdingLabel = t.keepHolding, Icon, onConfirm, tone = "danger", duration = 1200 }: {
  label: string;
  holdingLabel?: string;
  Icon?: LucideIcon;
  onConfirm: () => void;
  tone?: keyof typeof TONES;
  duration?: number;
}) {
  const { ink, fill } = TONES[tone];
  const width = useSharedValue(0);
  const progress = useSharedValue(0);
  const [holding, setHolding] = useState(false);
  const [done, setDone] = useState(false);

  const confirm = () => { setDone(true); onConfirm(); };
  const start = () => {
    setHolding(true);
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

  const text = done ? t.done : holding ? holdingLabel : label;
  const face = (on: boolean) => (
    <View style={styles.face}>
      {Icon && <Icon size={22} color={on ? color.white : ink} aria-hidden />}
      <Text style={[styles.label, { color: on ? color.white : ink }]} numberOfLines={1}>{text}</Text>
    </View>
  );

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
        style={[card, styles.button]}
      >
        <View style={styles.clipBox} onLayout={(e) => width.set(e.nativeEvent.layout.width)}>
          {face(false)}
          <Animated.View style={[StyleSheet.absoluteFill, styles.clipBox, clip]} aria-hidden>
            <Animated.View style={[styles.filled, { backgroundColor: fill }, counter]}>{face(true)}</Animated.View>
          </Animated.View>
        </View>
      </Press>
    </Pulse>
  );
}

const styles = StyleSheet.create({
  pulse: { borderRadius: 20 },
  button: { borderRadius: 20, padding: 0, overflow: "hidden" },
  clipBox: { overflow: "hidden", borderRadius: 20 },
  face: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 20 },
  filled: { position: "absolute", top: 0, bottom: 0, left: 0 },
  label: { flex: 1, fontSize: 16, fontWeight: "700" },
});
