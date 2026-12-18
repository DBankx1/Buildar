import * as Haptics from "expo-haptics";
import { useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Trash2, X } from "lucide-react-native";
import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { PhotoFacts } from "@/features/photos/components/photo-facts";
import { SavePhotoButton, type SaveState } from "@/features/photos/components/save-photo-button";
import { loadSitePhoto, removeSitePhoto } from "@/features/photos/repositories/photo-repository";
import { saveToPhotos } from "@/infrastructure/photo-library";
import { FieldError } from "@/shared/components/field-error";
import { HoldButton } from "@/shared/components/hold-button";
import { EASE_OUT, Press } from "@/shared/components/motion";
import { Bone, Skeleton } from "@/shared/components/skeleton";
import { SolidButton } from "@/shared/components/solid-button";
import { ZoomImage } from "@/shared/components/zoom-image";
import { useOnFocus } from "@/shared/hooks/use-on-focus";
import { day, when } from "@/shared/utils/format";
import { backOr, projectHref } from "@/shared/utils/navigation";
import { sitePhotos as t } from "@/strings";
import { color } from "@/theme";

// One site photo, full screen (DESIGN UI14, UI25). The small copy from the list shows at once and the original,
// untouched evidence, sharpens in over it. Pinch, drag and double-tap to look closer; a tap hides everything but
// the photo (UI19 rule 6). Below it: where and when it was taken, Save to Photos, and for the person who took it,
// hold to remove (DM47).
export default function SitePhoto() {
  const { id, photo } = useLocalSearchParams<{ id: string; photo: string }>();
  const { session } = useAuth();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { data, failed, retry } = useOnFocus(useCallback(() => loadSitePhoto(photo), [photo]));
  const [bare, setBare] = useState(false);
  const [save, setSave] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0); // a failed removal resets the hold button for another go

  const close = () => backOr(projectHref(id));
  const lift = bare && !reduced ? 16 : 0; // the chrome slides off the near edge as it fades

  const saveOriginal = async () => {
    if (!data) return;
    setError(null);
    setSave("saving");
    try {
      if (!(await saveToPhotos(data.originalUrl, `buildar-${data.id}.jpg`))) {
        setSave("idle");
        setError(t.saveDenied);
        return;
      }
      setSave("saved");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch {
      setSave("idle");
      setError(t.saveFailed);
    }
  };

  const remove = async () => {
    if (!data) return;
    setError(null);
    try {
      await removeSitePhoto(data.id);
      close(); // the lists reload on focus, so the photo is gone from them
    } catch {
      setError(t.removeFailed);
      setAttempt((n) => n + 1);
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="light" hidden={bare} />
      {!data && !failed && <Skeleton tone="purple" style={styles.center}><Bone w="88%" h="62%" r={12} /></Skeleton>}
      {failed && (
        <View style={[styles.center, styles.failed]}>
          <Text style={styles.failedText} accessibilityRole="alert">{t.openFailed}</Text>
          <SolidButton label={t.tryAgain} onPress={retry} />
        </View>
      )}
      {data && (
        <ZoomImage uri={data.originalUrl} preview={data.url} onTap={() => setBare((b) => !b)}
          label={t.photoA11y(day(data.takenAt), when(data.takenAt), data.stage?.name ?? "", "")} />
      )}

      <Animated.View pointerEvents={bare ? "none" : "box-none"}
        style={[styles.top, { paddingTop: insets.top + 8, opacity: bare ? 0 : 1, transform: [{ translateY: -lift }],
          transitionProperty: ["opacity", "transform"], transitionDuration: 250, transitionTimingFunction: EASE_OUT }]}>
        <Press onPress={close} accessibilityRole="button" accessibilityLabel={t.viewerClose} style={styles.round}>
          <X size={22} color={color.white} aria-hidden />
        </Press>
        <View style={styles.title}>
          <Text style={styles.titleText} numberOfLines={1} accessibilityRole="header">{data?.stage?.name ?? t.viewerTitle}</Text>
          {data && <Text style={styles.meta} numberOfLines={1}>{when(data.takenAt)}</Text>}
        </View>
      </Animated.View>

      {data && (
        <Animated.View pointerEvents={bare ? "none" : "box-none"}
          style={[styles.panel, { paddingBottom: insets.bottom + 16, opacity: bare ? 0 : 1, transform: [{ translateY: lift }],
            transitionProperty: ["opacity", "transform"], transitionDuration: 250, transitionTimingFunction: EASE_OUT }]}>
          <PhotoFacts takenAt={data.takenAt} distanceM={data.distanceM} stage={data.stage} by={data.by}
            byMe={data.authorId === session?.user.id} />
          <View style={styles.actions}>
            <SavePhotoButton state={save} onPress={saveOriginal} />
            {data.canRemove && (
              <HoldButton key={attempt} label={t.remove} holdingLabel={t.removing} doneLabel={t.removed} Icon={Trash2} onConfirm={remove} />
            )}
          </View>
          <FieldError text={error} tone="dark" center />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.ink },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  failed: { paddingHorizontal: 32, gap: 16 },
  failedText: { fontSize: 15, lineHeight: 22, color: color.onPurpleMuted, textAlign: "center" },
  top: { position: "absolute", left: 0, right: 0, top: 0, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12,
    paddingBottom: 12, backgroundColor: color.onPhoto },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: color.onPurpleOff },
  title: { flex: 1, minWidth: 0 },
  titleText: { fontSize: 16, fontWeight: "700", color: color.white },
  meta: { fontSize: 12, color: color.onPurpleMuted, marginTop: 1 },
  panel: { position: "absolute", left: 0, right: 0, bottom: 0, gap: 18, paddingTop: 20, paddingHorizontal: 20,
    borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: color.onPhoto },
  actions: { gap: 10 },
});
