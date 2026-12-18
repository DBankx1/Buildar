import { Image } from "expo-image";
import { MapPin } from "lucide-react-native";
import { memo } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Photo } from "@/features/photos/types/photo.types";
import type { PhotoGroup as Group } from "@/features/photos/utils/photo-view";
import { StageIcon } from "@/features/projects/components/stage-icon";
import { onSite } from "@/features/site/utils/site-geo";
import { Press } from "@/shared/components/motion";
import { UploadVeil } from "@/shared/components/upload-veil";
import { clock, day, distance } from "@/shared/utils/format";
import { sitePhotos as t } from "@/strings";
import { color, cardFade, shadow } from "@/theme";

export const GAP = 8;

// Project photos is a list of these: a group's heading (its stage, or its day), then its photos in rows of three.
// Rows, not whole groups, so the list draws only what's on screen however many photos a stage has.
export const PhotoGroupHead = memo(function PhotoGroupHead({ group, by, current }: {
  group: Group<Photo>; by: "stage" | "date"; current: number | null;
}) {
  const now = group.position !== null && group.position === current;
  return (
    <View style={styles.head}>
      {by === "stage" && (
        <View style={[styles.icon, now && styles.iconNow]}>
          <StageIcon position={group.position} color={now ? color.white : color.purple} size={21} />
        </View>
      )}
      <Text style={styles.title} accessibilityRole="header">{group.title ?? t.noStage}</Text>
      <Text style={styles.count}>{t.count(group.photos.length)}</Text>
    </View>
  );
});

export const PhotoRow = memo(function PhotoRow({ photos, by, size, uploading, onRetry }: {
  photos: Photo[]; by: "stage" | "date"; size: number; uploading: Map<string, "posting" | "failed">; onRetry: (id: string) => void;
}) {
  return (
    <View style={styles.row}>
      {photos.map((p) => (
        <View key={p.id} style={[styles.tile, { width: size, height: size * 1.25 }]}>
          <Tile photo={p} by={by} />
          {uploading.has(p.id) && (
            <Press onPress={() => onRetry(p.id)} disabled={uploading.get(p.id) !== "failed"} accessibilityRole="button"
              accessibilityState={{ busy: uploading.get(p.id) === "posting" }} style={StyleSheet.absoluteFill}>
              <UploadVeil state={uploading.get(p.id)!} radius={16} />
            </Press>
          )}
        </View>
      ))}
    </View>
  );
});

function Tile({ photo, by }: { photo: Photo; by: "stage" | "date" }) {
  const off = !onSite(photo.distanceM) && photo.distanceM !== null;
  const today = day(photo.takenAt) === "Today";
  // By date the day is the heading, so the tile shows the time; by stage it shows the day, or the time for today.
  const label = by === "date" || today ? clock(photo.takenAt) : day(photo.takenAt).replace(/^\w{3} /, "");
  return (
    <View style={StyleSheet.absoluteFill} accessible accessibilityRole="image"
      accessibilityLabel={t.photoA11y(day(photo.takenAt), clock(photo.takenAt), by === "date" ? photo.stage?.name ?? "" : "", off ? distance(photo.distanceM ?? 0) : "")}>
      <Image source={photo.url} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} recyclingKey={photo.id} aria-hidden />
      <View style={[StyleSheet.absoluteFill, styles.fade]} />
      {by === "date" && photo.stage && (
        <View style={styles.stage}><StageIcon position={photo.stage.position} size={14} color={color.white} /></View>
      )}
      {off && (
        <View style={styles.far}>
          <MapPin size={12} color={color.onPhotoFar} strokeWidth={2.4} aria-hidden />
          <Text style={styles.farText} maxFontSizeMultiplier={1.2}>{distance(photo.distanceM ?? 0)}</Text>
        </View>
      )}
      <Text style={styles.time} maxFontSizeMultiplier={1.2}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 40, marginTop: 22, marginBottom: 12, marginHorizontal: 18 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: color.pill },
  iconNow: { backgroundColor: color.purple },
  title: { flex: 1, fontSize: 16, fontWeight: "700", color: color.ink },
  count: { fontSize: 13, color: color.cement },
  row: { flexDirection: "row", gap: GAP, paddingHorizontal: 16, marginBottom: GAP },
  tile: { borderRadius: 16, overflow: "hidden", backgroundColor: color.placeholder, boxShadow: shadow },
  fade: { experimental_backgroundImage: cardFade },
  stage: { position: "absolute", top: 6, left: 6, width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center",
    backgroundColor: color.onPhoto, borderWidth: 1, borderColor: color.onPhotoLine },
  far: { position: "absolute", top: 6, right: 6, minHeight: 22, flexDirection: "row", alignItems: "center", gap: 3, paddingLeft: 5, paddingRight: 7,
    borderRadius: 11, backgroundColor: color.onPhoto, borderWidth: 1, borderColor: color.onPhotoLine },
  farText: { color: color.onPhotoFar, fontSize: 11, fontWeight: "800" },
  time: { position: "absolute", left: 8, bottom: 7, color: color.white, fontSize: 12, fontWeight: "700", fontVariant: ["tabular-nums"] },
});
