import { Image } from "expo-image";
import { useState } from "react";
import { FlatList, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated from "react-native-reanimated";
import type { Photo } from "@/features/photos/types/photo.types";
import { EvidenceStamp } from "@/features/reviews/components/evidence-stamp";
import { EASE_OUT } from "@/shared/components/motion";
import { when } from "@/shared/utils/format";
import { signedImage } from "@/shared/utils/signed-image";
import { dash as t } from "@/strings";
import { color } from "@/theme";

const PHOTO_H = 340;

// The submission's photos, large, one page each (DESIGN UI14). Swiping is the platform's own paging.
export function ReviewPhotos({ photos }: { photos: Photo[] }) {
  const { width } = useWindowDimensions(); // pages are measured in pixels: a horizontal list gives no % height
  const [page, setPage] = useState(0);
  const w = width - 32;

  return (
    <View style={[styles.frame, { width: w }]}>
      <FlatList
        horizontal
        pagingEnabled
        data={photos}
        keyExtractor={(p) => p.id}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / w))}
        renderItem={({ item, index }) => {
          const label = `${t.photoOf(index + 1, photos.length)}, ${when(item.takenAt)}`;
          return (
            <View style={{ width: w, height: PHOTO_H }}>
              <Image source={signedImage(item.url)} style={StyleSheet.absoluteFill} contentFit="cover" transition={150}
                alt={label} accessible accessibilityRole="image" accessibilityLabel={label} />
              <EvidenceStamp takenAt={item.takenAt} distanceM={item.distanceM} long />
            </View>
          );
        }}
      />
      {photos.length > 1 && (
        <View style={styles.dots} pointerEvents="none" aria-hidden>
          {photos.map((_, i) => (
            <Animated.View key={i} style={[styles.dot, i === page && styles.on, {
              transitionProperty: ["width", "backgroundColor"], transitionDuration: 200, transitionTimingFunction: EASE_OUT,
            }]} />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { height: PHOTO_H, borderRadius: 24, overflow: "hidden", backgroundColor: color.ink, alignSelf: "center" },
  dots: { position: "absolute", top: 12, left: 0, right: 0, flexDirection: "row", justifyContent: "center", gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: color.onPhotoLine },
  on: { width: 20, backgroundColor: color.white },
});
