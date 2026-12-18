import { Camera } from "lucide-react-native";
import { StyleSheet } from "react-native";
import Animated, { Keyframe } from "react-native-reanimated";
import { EASE_OUT_FN, Press } from "@/shared/components/motion";
import { color, shadow } from "@/theme";

// Rises in once as the page opens (spatial: it comes from the thumb's corner); reduce motion shows it still.
const RISE = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: 16 }, { scale: 0.92 }] },
  100: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }], easing: EASE_OUT_FN },
}).duration(260).delay(150);

// The camera, floating in the bottom right corner under the thumb (UI19 rule 8).
export function TakePhotoButton({ label, bottom, onPress }: { label: string; bottom: number; onPress: () => void }) {
  return (
    <Animated.View entering={RISE} style={[styles.spot, { bottom }]}>
      <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={styles.button}>
        <Camera size={26} color={color.white} strokeWidth={2.2} aria-hidden />
      </Press>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  spot: { position: "absolute", right: 20 },
  button: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center", backgroundColor: color.purple,
    boxShadow: shadow },
});
