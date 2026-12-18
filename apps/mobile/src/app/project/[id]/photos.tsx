import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ChevronLeft, ImageOff } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, Keyframe } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PhotoFilters } from "@/features/photos/components/photo-filters";
import { GAP, PhotoGroupHead, PhotoRow } from "@/features/photos/components/photo-group";
import { TakePhotoButton } from "@/features/photos/components/take-photo-button";
import { retryUpload, useUploads } from "@/features/photos/hooks/use-uploads";
import { listSitePhotos } from "@/features/photos/repositories/photo-repository";
import { takeSitePhoto } from "@/features/photos/services/site-photo-service";
import type { Photo } from "@/features/photos/types/photo.types";
import { arrangePhotos, toRows, whereCounts, withUploads, type GridItem, type PhotoView } from "@/features/photos/utils/photo-view";
import { DashError } from "@/shared/components/dash-states";
import { EASE_OUT_FN, Press } from "@/shared/components/motion";
import { Bone, Skeleton } from "@/shared/components/skeleton";
import { Toast } from "@/shared/components/toast";
import { useToast } from "@/shared/hooks/use-toast";
import { backOr, projectHref } from "@/shared/utils/navigation";
import { sitePhotos as t, you } from "@/strings";
import { card, color, screen, shadowSoft } from "@/theme";

const REVEAL = FadeIn.duration(160);
const RELOAD_MS = 220; // long enough to read as reloading and let the bar's thumb finish its slide unhindered
// The empty filter's picture settles in as the filter empties it (state indication); the words fade in after it.
const SETTLE = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.9 }] },
  100: { opacity: 1, transform: [{ scale: 1 }], easing: EASE_OUT_FN },
}).duration(280);

// Every photo from site, from the ⋮ menu or "See all" on Overview (DESIGN UI25): by stage or by day, newest or oldest
// first, on or off site. The bar answers a tap at once; the grid shows its skeleton, then the photos in their new order.
export default function SitePhotos() {
  const { id, current, take } = useLocalSearchParams<{ id: string; current?: string; take?: string }>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [photos, setPhotos] = useState<Photo[]>();
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<PhotoView>({ by: "stage", order: "new", where: "all" }); // what the bar shows
  const [shown, setShown] = useState(view); // what the grid shows
  const [reloading, setReloading] = useState(false);
  const [changed, setChanged] = useState(false); // the page opens still; only a filter change fades the grid in (rule 7)
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const { toast, say } = useToast();

  const load = useCallback(() => {
    let live = true;
    setFailed(false);
    listSitePhotos(id).then((p) => live && setPhotos(p), () => live && setFailed(true));
    return () => { live = false; };
  }, [id]);
  useFocusEffect(load);

  // A photo going up from here waits, loading, in its group; once the server has it, reload so it stays.
  const { uploads, posted } = useUploads(id);
  const uploading = useMemo(() => new Map(uploads.flatMap((u) => (u.state === "posted" ? [] : [[u.id, u.state] as const]))), [uploads]);
  const postedBefore = useRef(posted);
  useEffect(() => {
    if (posted > postedBefore.current) load();
    postedBefore.current = posted;
  }, [posted, load]);

  const takePhoto = async () => {
    if (await takeSitePhoto(id)) return;
    say(t.cameraDenied);
  };

  // The tap only swaps the grid for its light skeleton, so the bar's thumb and chips move straight away; the photos
  // come back in their new order a beat later, from the top. Quick taps in a row reload once, for the last one.
  const change = (next: PhotoView) => {
    setView(next);
    setReloading(true);
    setChanged(true);
    clearTimeout(settle.current);
    settle.current = setTimeout(() => { setShown(next); setReloading(false); }, RELOAD_MS);
  };
  useEffect(() => () => clearTimeout(settle.current), []);

  const all = useMemo(() => (photos ? withUploads(photos, uploads) : []), [photos, uploads]);
  const rows = useMemo(() => toRows(arrangePhotos(all, shown), 3), [all, shown]);
  const counts = useMemo(() => whereCounts(all), [all]);
  const size = Math.floor((width - 32 - GAP * 2) / 3);
  const stageNow = current ? Number(current) : null;
  const openPhoto = useCallback((photo: string) => router.push({ pathname: "/project/[id]/site-photo", params: { id, photo } }), [id]);
  const renderItem = useCallback(({ item }: { item: GridItem<Photo> }) => (item.kind === "head"
    ? <PhotoGroupHead group={item.group} by={shown.by} current={stageNow} />
    : <PhotoRow photos={item.photos} by={shown.by} size={size} uploading={uploading} onOpen={openPhoto} onRetry={retryUpload} />),
    [shown.by, stageNow, size, uploading, openPhoto]);

  const top = (
    <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
      <Press onPress={() => backOr(projectHref(id))} accessibilityRole="button" accessibilityLabel={you.back} style={[card, styles.back]}>
        <ChevronLeft size={24} color={color.ink} aria-hidden />
      </Press>
      <Text style={styles.title} accessibilityRole="header">{t.title}</Text>
    </View>
  );

  if (failed) return <DashError message={t.loadFailed} retry={t.tryAgain} onRetry={load} />;
  return (
    <View style={screen}>
      <StatusBar style="dark" />
      {top}
      {!photos ? <GridSkeleton size={size} /> : (
        <>
          <PhotoFilters view={view} counts={counts} onChange={change} />
          {reloading ? <GridSkeleton size={size} bar={false} /> : (
            <Animated.View entering={changed ? REVEAL : undefined} style={styles.grid}>
              <Animated.FlatList
                data={rows}
                keyExtractor={(r) => r.key}
                renderItem={renderItem}
                ListEmptyComponent={<NoPhotos off={shown.where === "off"} />}
                contentContainerStyle={{ paddingBottom: insets.bottom + (take ? 112 : 32) }}
                initialNumToRender={8}
                maxToRenderPerBatch={6}
                windowSize={5}
              />
            </Animated.View>
          )}
        </>
      )}
      {take && photos && <TakePhotoButton label={t.takeA11y("")} bottom={insets.bottom + 20} onPress={takePhoto} />}
      {toast && <Toast key={toast} text={toast} bottom={insets.bottom + 100} />}
    </View>
  );
}

// A filter with nothing in it: a picture of a missing photo, then what the filter means.
function NoPhotos({ off }: { off: boolean }) {
  return (
    <View style={styles.none}>
      <Animated.View entering={SETTLE} style={styles.noneIcon}>
        <ImageOff size={30} color={color.purple} strokeWidth={1.8} aria-hidden />
      </Animated.View>
      <Animated.View entering={FadeIn.duration(220).delay(120)} style={styles.noneText}>
        <Text style={styles.noneTitle} accessibilityRole="header">{off ? t.noneOff : t.noneOn}</Text>
        <Text style={styles.noneBody}>{off ? t.noneOffBody : t.noneOnBody}</Text>
      </Animated.View>
    </View>
  );
}

// The grid loading: a group's heading and two rows of photos; with `bar`, the filter bar too (the page's first load).
function GridSkeleton({ size, bar = true }: { size: number; bar?: boolean }) {
  return (
    <Skeleton style={styles.skeleton}>
      {bar && <Bone h={48} r={24} />}
      {bar && <Bone w="60%" h={40} r={20} style={styles.gapTop} />}
      <View style={[styles.boneHead, bar && styles.gapTop]}>
        <Bone w={40} h={40} r={12} />
        <Bone w="45%" h={18} />
      </View>
      <View style={styles.bones}>
        {Array.from({ length: 6 }, (_, i) => <Bone key={i} w={size} h={size * 1.25} r={16} />)}
      </View>
    </Skeleton>
  );
}

const styles = StyleSheet.create({
  top: { zIndex: 1, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingBottom: 8, backgroundColor: color.bar },
  back: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", boxShadow: shadowSoft },
  title: { flex: 1, fontSize: 22, fontWeight: "800", color: color.ink, letterSpacing: -0.4 },
  none: { paddingHorizontal: 32, paddingTop: 56, alignItems: "center" },
  noneIcon: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center", marginBottom: 16,
    backgroundColor: color.pill, borderWidth: 6, borderColor: color.glass },
  noneText: { alignItems: "center", maxWidth: 300 },
  noneTitle: { fontSize: 18, fontWeight: "800", color: color.ink, textAlign: "center", letterSpacing: -0.2 },
  noneBody: { marginTop: 6, fontSize: 14.5, lineHeight: 21, color: color.cement, textAlign: "center" },
  grid: { flex: 1 },
  skeleton: { paddingHorizontal: 16, paddingTop: 16 },
  gapTop: { marginTop: 12 },
  bones: { flexDirection: "row", flexWrap: "wrap", gap: GAP, marginTop: 12 },
  boneHead: { flexDirection: "row", alignItems: "center", gap: 12, marginHorizontal: 2, marginTop: 6 },
});
