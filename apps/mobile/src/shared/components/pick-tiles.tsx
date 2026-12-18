import { Camera, FileText } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { Press } from "@/shared/components/motion";
import { projectSetup as t } from "@/strings";
import { color } from "@/theme";

// The two ways a paper comes in: a photo of it, or a file from the phone. Two large targets side by side.
export function PickTiles({ onPick, fileHint = t.chooseFileHint, disabled = false }: {
  onPick: (how: "camera" | "file") => void; fileHint?: string; disabled?: boolean;
}) {
  return (
    <View style={styles.picks}>
      <Pick Icon={Camera} label={t.takePhoto} hint={t.takePhotoHint} disabled={disabled} onPress={() => onPick("camera")} />
      <Pick Icon={FileText} label={t.chooseFile} hint={fileHint} disabled={disabled} onPress={() => onPick("file")} />
    </View>
  );
}

function Pick({ Icon, label, hint, disabled, onPress }: { Icon: typeof Camera; label: string; hint: string; disabled: boolean; onPress: () => void }) {
  return (
    <View style={styles.grow}>
      <Press onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={`${label}. ${hint}`}
        accessibilityState={{ disabled }} style={[styles.pick, disabled && styles.off]}>
        <Icon size={22} color={color.purple} aria-hidden />
        <Text style={styles.pickText}>{label}</Text>
        <Text style={styles.pickHint}>{hint}</Text>
      </Press>
    </View>
  );
}

const styles = StyleSheet.create({
  picks: { flexDirection: "row", gap: 10 },
  grow: { flex: 1 },
  pick: { minHeight: 92, borderRadius: 16, backgroundColor: color.pill, alignItems: "center", justifyContent: "center", gap: 4, padding: 8 },
  off: { opacity: 0.45 },
  pickText: { fontSize: 14, fontWeight: "700", color: color.purple, textAlign: "center" },
  pickHint: { fontSize: 12, color: color.cement, textAlign: "center" },
});
