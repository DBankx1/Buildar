import { StyleSheet, TextInput, type StyleProp, type TextInputProps, type TextStyle } from "react-native";
import Animated, { useAnimatedProps, type SharedValue } from "react-native-reanimated";

const AnimatedInput = Animated.createAnimatedComponent(TextInput);

// Text that follows a shared value on the UI thread, so a number can track a finger with no React render per frame.
// A read-only TextInput is the one text view whose content Reanimated can set natively.
export function LiveText({ text, style }: { text: SharedValue<string>; style?: StyleProp<TextStyle> }) {
  const props = useAnimatedProps(() => ({ text: text.get(), defaultValue: text.get() }) as unknown as TextInputProps);
  return (
    <AnimatedInput
      editable={false}
      accessibilityRole="text" // read as text, not as a disabled field
      underlineColorAndroid="transparent"
      pointerEvents="none"
      style={[styles.reset, style]}
      animatedProps={props}
    />
  );
}

const styles = StyleSheet.create({ reset: { padding: 0, margin: 0 } });
