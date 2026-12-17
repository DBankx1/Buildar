import { Check, Plus } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { Chip } from "@/components/chip";
import { FileRow } from "@/components/file-row";
import { GROW, Press, Pulse, Reveal } from "@/components/motion";
import { PickTiles } from "@/components/pick-tiles";
import type { Need } from "@/lib/setup";
import { projectSetup as t } from "@/strings";
import { card, color } from "@/theme";

// One kind of paper in a setup section: what it is, whether it's needed, its newest file, and how to add one.
// "Add file" opens this same card into the two ways in (UI19 rule 2); the screen dims the other slots (rule 6).
export function PaperSlot({ name, hint, need, file, uploading, open, error, onOpen, onClose, onPick, onView }: {
  name: string;
  hint: string;
  need: Need;
  file: { name: string; meta: string } | null;
  uploading: string | null; // the name of the file on its way up
  open: boolean;
  error: string | null;
  onOpen: () => void;
  onClose: () => void;
  onPick: (how: "camera" | "file") => void;
  onView: () => void;
}) {
  const tag = file
    ? <Chip tone="approved" icon={<Check size={13} color={color.approved} strokeWidth={2.6} aria-hidden />}>{t.status.added}</Chip>
    : <Chip tone={need === "required" ? "waiting" : "neutral"}>{t.need[need]}</Chip>;

  return (
    <Animated.View layout={GROW}>
      <Pulse when={file?.name} style={styles.pulse}>
        <View style={[card, styles.slot]}>
          <View style={styles.top}>
            <View style={styles.grow}>
              <Text style={styles.name}>{name}</Text>
              <Text style={styles.hint}>{hint}</Text>
            </View>
            {tag}
          </View>
          {uploading
            ? <FileRow key="up" name={uploading} meta={t.uploading} uploading label={t.uploading} />
            : file && <FileRow key={file.name} name={file.name} meta={file.meta} label={t.openFile(name)} onPress={onView} />}
          {error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
          {open ? (
            <Reveal ground={color.white}>
              <PickTiles onPick={onPick} />
              <Press onPress={onClose} accessibilityRole="button" style={styles.cancel}>
                <Text style={styles.cancelText}>{t.cancel}</Text>
              </Press>
            </Reveal>
          ) : (
            <Press onPress={onOpen} disabled={!!uploading} accessibilityRole="button" accessibilityState={{ disabled: !!uploading, expanded: false }}
              accessibilityLabel={`${file ? t.replaceFile : t.addFile}: ${name}`} style={styles.add}>
              <Plus size={20} color={color.purple} aria-hidden />
              <Text style={styles.addText}>{file ? t.replaceFile : t.addFile}</Text>
            </Press>
          )}
        </View>
      </Pulse>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pulse: { borderRadius: 24 },
  slot: { padding: 16, gap: 12 },
  top: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  grow: { flex: 1 },
  name: { fontSize: 15, fontWeight: "700", color: color.ink },
  hint: { fontSize: 13, lineHeight: 18, color: color.cement, marginTop: 3 },
  error: { fontSize: 14, lineHeight: 20, color: color.problem },
  add: { minHeight: 48, borderRadius: 14, borderWidth: 1.5, borderStyle: "dashed", borderColor: color.blockLine,
    flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center" },
  addText: { fontSize: 15, fontWeight: "700", color: color.purple },
  cancel: { minHeight: 48, alignItems: "center", justifyContent: "center", marginTop: 4 },
  cancelText: { fontSize: 15, fontWeight: "700", color: color.purple },
});
