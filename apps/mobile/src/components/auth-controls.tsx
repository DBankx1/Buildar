import { forwardRef, useState, type ComponentRef } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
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
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy }}
      style={({ pressed }) => [styles.button, disabled && !busy && styles.off, pressed && styles.pressed]}
    >
      {busy ? <ActivityIndicator color={color.purple} /> : <Text style={[styles.buttonText, disabled && styles.buttonTextOff]}>{label}</Text>}
    </Pressable>
  );
}

export function TextLink({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityState={{ disabled }} hitSlop={8} style={styles.link}>
      <Text style={[styles.linkText, disabled && styles.linkOff]}>{label}</Text>
    </Pressable>
  );
}

export function ErrorLine({ text }: { text: string | null }) {
  if (!text) return null;
  return <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">{text}</Text>;
}

export function Hint({ text }: { text: string }) {
  return <Text style={styles.hint}>{text}</Text>;
}

const styles = StyleSheet.create({
  field: {
    height: 56, borderRadius: radius, backgroundColor: color.white, flexDirection: "row", alignItems: "center",
    borderWidth: 2, borderColor: color.white,
  },
  prefix: {
    fontSize: type.input, fontWeight: "600", color: color.purple, paddingLeft: 16, paddingRight: 12,
    borderRightWidth: 1, borderRightColor: color.joint, lineHeight: 28,
  },
  input: { flex: 1, height: "100%", paddingHorizontal: 14, fontSize: type.input, color: color.ink, outlineColor: "transparent" }, // the field draws its own focus border
  focused: { borderColor: color.yellow },
  button: {
    height: 54, borderRadius: radius, backgroundColor: color.white,
    alignItems: "center", justifyContent: "center", marginTop: 4,
  },
  off: { backgroundColor: "rgba(255,255,255,0.16)" },
  pressed: { opacity: 0.85 },
  buttonText: { fontSize: 16, fontWeight: "700", color: color.purple },
  buttonTextOff: { color: color.onPurpleMuted },
  link: { alignSelf: "center", minHeight: 48, justifyContent: "center", paddingHorizontal: 8 },
  linkText: { fontSize: type.body, fontWeight: "600", color: color.white, textDecorationLine: "underline" },
  linkOff: { color: color.onPurpleMuted, textDecorationLine: "none" },
  error: { fontSize: type.label + 1, lineHeight: 20, color: color.onPurpleError, textAlign: "center" },
  hint: { fontSize: type.label, color: color.onPurpleMuted, textAlign: "center" },
});
