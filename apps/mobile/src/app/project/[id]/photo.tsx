import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Clock, RotateCcw, X } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StagePicker } from "@/features/photos/components/stage-picker";
import { startUpload } from "@/features/photos/hooks/use-uploads";
import { stageChoices, type StageChoice } from "@/features/photos/repositories/photo-repository";
import { pickFile } from "@/infrastructure/file-picker";
import { currentFix, type Fix } from "@/infrastructure/location";
import { FieldError } from "@/shared/components/field-error";
import { Press } from "@/shared/components/motion";
import { SolidButton } from "@/shared/components/solid-button";
import { sitePhotos as t } from "@/strings";
import { card, color, shadowUp } from "@/theme";

// After the camera: the photo, the stage it's for (the one being built, one tap to change), then post (DESIGN UI25).
// Where the phone is gets found while the person looks, so posting rarely waits for it.
export default function PhotoCheck() {
  const { id, uri: first } = useLocalSearchParams<{ id: string; uri: string }>();
  const insets = useSafeAreaInsets();
  const [uri, setUri] = useState(first);
  const [choices, setChoices] = useState<StageChoice[]>([]);
  const [stageId, setStageId] = useState<string | null>(); // undefined until chosen: the stage being built
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fix = useRef<Promise<Fix | null>>(null);

  useEffect(() => {
    let live = true;
    fix.current = currentFix().catch(() => null);
    stageChoices(id).then((c) => live && setChoices(c), () => live && setError(t.postFailed));
    return () => { live = false; };
  }, [id]);

  const retake = async () => {
    const shot = await pickFile("camera", "site-photo");
    if (shot === "denied") return setError(t.cameraDenied);
    if (!shot) return;
    setUri(shot.file.uri);
    fix.current = currentFix().catch(() => null); // a retake may be from another spot
  };

  const post = async () => {
    const stage = stageId === undefined ? choices[0]?.id : stageId;
    if (stage === undefined || busy) return;
    setBusy(true);
    setError(null);
    try {
      const where = await fix.current;
      if (!where) {
        setError(t.locationDenied);
        fix.current = currentFix().catch(() => null); // ask again on the next try
        return;
      }
      // The upload carries on behind; the photo waits, loading, where it will land (DESIGN UI25).
      const chosen = choices.find((c) => c.id === stage);
      startUpload(id, chosen ? { id: chosen.id, name: chosen.name, position: chosen.position } : null, uri, where);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.back();
    } catch {
      setError(t.postFailed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <View style={styles.pic}>
        <Image source={uri} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={t.checkA11y} accessible />
        <View style={styles.when}>
          <Clock size={14} color={color.white} strokeWidth={2.4} aria-hidden />
          <Text style={styles.whenText}>{t.justNow}</Text>
        </View>
        <Press onPress={() => router.back()} accessibilityRole="button" accessibilityLabel={t.close}
          style={[styles.close, { top: insets.top + 8 }]} hitSlop={8}>
          <X size={24} color={color.white} aria-hidden />
        </Press>
      </View>
      <ScrollView style={styles.sheet} contentContainerStyle={[styles.sheetBody, { paddingBottom: insets.bottom + 16 }]} bounces={false}>
        <Text style={styles.label}>{t.stageFor}</Text>
        <StagePicker choices={choices} value={stageId === undefined ? choices[0]?.id ?? null : stageId} onChange={setStageId} />
        <FieldError text={error} />
        <View style={styles.actions}>
          <Press onPress={retake} accessibilityRole="button" accessibilityLabel={t.retake} style={[card, styles.retake]}>
            <RotateCcw size={20} color={color.purple} aria-hidden />
            <Text style={styles.retakeText}>{t.retake}</Text>
          </Press>
          <View style={styles.grow}>
            <SolidButton label={t.post} onPress={post} busy={busy} disabled={!choices.length} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.ink },
  pic: { flex: 1, minHeight: 260 },
  when: { position: "absolute", left: 16, bottom: 44, minHeight: 30, flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 11, borderRadius: 15, backgroundColor: color.onPhoto, borderWidth: 1, borderColor: color.onPhotoLine },
  whenText: { color: color.white, fontSize: 13, fontWeight: "700" },
  close: { position: "absolute", left: 16, width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center",
    backgroundColor: color.onPhoto, borderWidth: 1, borderColor: color.onPhotoLine },
  sheet: { flexGrow: 0, marginTop: -28, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: color.ground, boxShadow: shadowUp },
  sheetBody: { paddingHorizontal: 16, paddingTop: 18, gap: 12 },
  label: { fontSize: 13, fontWeight: "600", color: color.cement, marginHorizontal: 4 },
  actions: { flexDirection: "row", gap: 10, marginTop: 4 },
  retake: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 18, borderRadius: 16 },
  retakeText: { fontSize: 16, fontWeight: "700", color: color.purple },
  grow: { flex: 1 },
});
