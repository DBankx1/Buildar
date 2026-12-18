import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { sitePlaceholder } from "@/features/site/repositories/site-assets";
import { EASE_OUT } from "@/shared/components/motion";
import { color } from "@/theme";

// The building rises from the ground: a cover of the drawing's own grey slides up and off (UI19 rule 5).
const BUILD_UP = { from: { transform: [{ translateY: "0%" }] }, to: { transform: [{ translateY: "-101%" }] } };

// Rule 7: home is opened many times a day, so it plays only on the first placeholders of a session.
let built = false;

// Stands in for site photos on a project that has none yet. Grey line art, so it never passes for evidence.
export function SitePlaceholder({ label }: { label?: string }) {
  const reduced = useReducedMotion();
  const [play] = useState(() => !built && !reduced);
  useEffect(() => { built = true; }, []);
  return (
    <View style={[StyleSheet.absoluteFill, styles.clip]}>
      <Image source={sitePlaceholder} style={StyleSheet.absoluteFill} contentFit="cover" alt={label ?? ""}
        accessible={!!label} accessibilityRole="image" accessibilityLabel={label} />
      {play && (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.cover, {
          animationName: BUILD_UP, animationDuration: 900, animationDelay: 150, animationTimingFunction: EASE_OUT, animationFillMode: "both",
        }]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: "hidden" },
  cover: { backgroundColor: color.placeholder },
});
