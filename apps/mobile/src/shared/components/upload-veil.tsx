import { RotateCcw } from "lucide-react-native";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import Animated, { FadeOut } from "react-native-reanimated";
import { Bone, Skeleton } from "@/shared/components/skeleton";
import { sitePhotos as t } from "@/strings";
import { color } from "@/theme";

// Over a photo still going up: the skeleton breathes over the phone's own copy until the server has it, then lifts
// away (state indication). One that failed says so; its frame's press tries again. Reduce motion: the skeleton stays still.
export function UploadVeil({ state, radius }: { state: "posting" | "failed"; radius: number }) {
  if (state === "failed") {
    return (
      <View style={[StyleSheet.absoluteFill, styles.failed]} accessibilityRole="alert">
        <RotateCcw size={22} color={color.white} strokeWidth={2.4} aria-hidden />
        <Text style={styles.text} maxFontSizeMultiplier={1.3}>{t.uploadFailed}</Text>
      </View>
    );
  }
  return (
    <Animated.View exiting={FadeOut.duration(220)} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Skeleton style={StyleSheet.absoluteFill}>
        <Bone h="100%" r={radius} />
      </Skeleton>
      <View style={styles.label}>
        <ActivityIndicator size="small" color={color.white} />
        <Text style={styles.text} maxFontSizeMultiplier={1.3}>{t.posting}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  label: { position: "absolute", left: 0, right: 0, bottom: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  failed: { alignItems: "center", justifyContent: "center", gap: 8, padding: 12, backgroundColor: color.onPhoto },
  text: { color: color.white, fontSize: 13, fontWeight: "700", textAlign: "center" },
});
