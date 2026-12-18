import { Check, Download } from "lucide-react-native";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Crossfade, Press, Pulse } from "@/shared/components/motion";
import { sitePhotos as t } from "@/strings";
import { color } from "@/theme";

export type SaveState = "idle" | "saving" | "saved";

// Saves the original to the phone's photos, on the dark viewer. The icon crossfades with scale and blur from the
// download arrow to a spinner to a tick (UI19 rule 3), and the button pulses once when the photo is saved (rule 1).
export function SavePhotoButton({ state, onPress }: { state: SaveState; onPress: () => void }) {
  const saved = state === "saved";
  return (
    <Pulse when={saved} style={styles.wrap}>
      <Press
        onPress={onPress}
        disabled={state !== "idle"}
        accessibilityRole="button"
        accessibilityLabel={saved ? t.saved : t.save}
        accessibilityState={{ busy: state === "saving", disabled: state !== "idle" }}
        style={styles.button}
      >
        <Crossfade active={state} style={styles.icon} items={{
          idle: <Download size={20} color={color.white} strokeWidth={2.4} aria-hidden />,
          saving: <ActivityIndicator color={color.white} />,
          saved: <Check size={20} color={color.onPhotoOk} strokeWidth={2.8} aria-hidden />,
        }} />
        <View style={styles.label}>
          <Text style={[styles.text, saved && styles.done]} numberOfLines={1}>{saved ? t.saved : t.save}</Text>
        </View>
      </Press>
    </Pulse>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: 26 },
  button: { minHeight: 52, borderRadius: 26, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
    paddingHorizontal: 20, backgroundColor: color.onPurpleOff },
  icon: { width: 24, height: 24 },
  label: { flexShrink: 1 },
  text: { fontSize: 16, fontWeight: "700", color: color.white },
  done: { color: color.onPhotoOk },
});
