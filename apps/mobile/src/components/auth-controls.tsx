import { forwardRef, useState, type ComponentRef } from "react";
import { ActivityIndicator, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import Animated from "react-native-reanimated";
import { Crossfade, EASE_OUT, Press, Reveal } from "@/components/motion";
import { color, radius, type } from "@/theme";

// White controls on the purple ground: inputs, the main button, a text link and an error line.
// `prefix` is fixed text shown before the input, like a country code.
export const Field = forwardRef<ComponentRef<typeof TextInput>, TextInputProps & { prefix?: string }>(function Field({ prefix, ...props }, ref) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.field, focused && styles.focused]}>
      {prefix && <Text style={styles.prefix} accessibilityElementsHidden importantForAccessibility="no">{prefix}</Text>}
      <TextInput
        ref={ref}
        placeholderTextColor={color.cement}
        selectionColor={color.purple}
        {...props}
        onFocus={(e) => { setFocused(true); props.onFocus?.(e); }}
        onBlur={(e) => { setFocused(false); props.onBlur?.(e); }}
        style={[styles.input, props.style]}
      />
    </View>
  );
});

export function MainButton({ label, onPress, busy = false, disabled = false }: {
  label: string; onPress: () => void; busy?: boolean; disabled?: boolean;
}) {
  const off = busy || disabled;
  // Full width at the bottom of the form (UI19 rule 8); the label crossfades into the spinner (rule 3).
  return (
    <Press
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy }}
      style={[styles.button, {
        backgroundColor: disabled && !busy ? color.onPurpleOff : color.white,
        transitionProperty: "backgroundColor", transitionDuration: 180, transitionTimingFunction: EASE_OUT,
      }]}
    >
      <Crossfade active={busy ? "busy" : "label"} style={styles.fill} items={{
        label: <Animated.Text style={[styles.buttonText, {
          color: disabled ? color.onPurpleMuted : color.purple,
          transitionProperty: "color", transitionDuration: 180, transitionTimingFunction: EASE_OUT,
        }]}>{label}</Animated.Text>,
        busy: <ActivityIndicator color={color.purple} />,
      }} />
    </Press>
  );
}

export function TextLink({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Press onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityState={{ disabled }} hitSlop={8} style={styles.link}>
      <Text style={[styles.linkText, disabled && styles.linkOff]}>{label}</Text>
    </Press>
  );
}

export function ErrorLine({ text }: { text: string | null }) {
  if (!text) return null;
  // Wiped in, and again when the message changes (UI19 rule 5).
  return (
    <Reveal key={text}>
      <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">{text}</Text>
    </Reveal>
  );
}

export function Hint({ text }: { text: string }) {
  return <Text style={styles.hint}>{text}</Text>;
}

// A field's visible label, and small print under a form, both on purple.
export function Label({ text }: { text: string }) {
  return <Text style={styles.label}>{text}</Text>;
}
export function Note({ text }: { text: string }) {
  return <Text style={styles.note}>{text}</Text>;
}

const styles = StyleSheet.create({
  field: {
    minHeight: 56, borderRadius: radius, backgroundColor: color.white, flexDirection: "row", alignItems: "center", // grows with large text
    borderWidth: 2, borderColor: color.white,
  },
  prefix: {
    fontSize: type.input, fontWeight: "600", color: color.purple, paddingLeft: 16, paddingRight: 12,
    borderRightWidth: 1, borderRightColor: color.joint, lineHeight: 28,
  },
  input: { flex: 1, alignSelf: "stretch", paddingHorizontal: 14, paddingVertical: 12, fontSize: type.input, color: color.ink, outlineColor: "transparent" }, // the field draws its own focus border
  focused: { borderColor: color.yellow },
  button: {
    minHeight: 54, borderRadius: radius, backgroundColor: color.white,
    alignItems: "center", justifyContent: "center", marginTop: 4,
  },
  fill: { alignSelf: "stretch", minHeight: 54 },
  buttonText: { fontSize: 16, fontWeight: "700" },
  link: { alignSelf: "center", minHeight: 48, justifyContent: "center", paddingHorizontal: 8 },
  linkText: { fontSize: type.body, fontWeight: "600", color: color.white, textDecorationLine: "underline" },
  linkOff: { color: color.onPurpleMuted, textDecorationLine: "none" },
  error: { fontSize: type.label + 1, lineHeight: 20, color: color.onPurpleError, textAlign: "center" },
  hint: { fontSize: type.label, color: color.onPurpleMuted, textAlign: "center" },
  label: { fontSize: type.label, fontWeight: "600", color: color.onPurpleMuted, marginBottom: -6, marginTop: 2 },
  note: { fontSize: type.label, lineHeight: 19, color: color.onPurpleMuted },
});
