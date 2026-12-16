import { Image } from "expo-image";
import { FlatList, StyleSheet, View } from "react-native";
import { EvidenceStamp } from "@/components/evidence-stamp";
import type { Photo } from "@/lib/dashboard";
import { when } from "@/lib/progress";
import { dash as t } from "@/strings";
import { color, shadow } from "@/theme";

// The newest site photos, side by side, each with its server-time stamp (DESIGN UI14).
export function PhotoStrip({ photos }: { photos: Photo[] }) {
  return (
    <FlatList
      horizontal
      data={photos}
      keyExtractor={(p) => p.id}
      showsHorizontalScrollIndicator={false}
      snapToInterval={210}
      decelerationRate="fast"
      contentContainerStyle={styles.list}
      renderItem={({ item }) => (
        <View style={styles.shot}>
          <Image source={item.url} style={StyleSheet.absoluteFill} contentFit="cover" transition={150}
            alt={t.heroPhoto(when(item.takenAt))} accessible accessibilityRole="image" accessibilityLabel={t.heroPhoto(when(item.takenAt))} />
          <EvidenceStamp takenAt={item.takenAt} distanceM={item.distanceM} />
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 20, gap: 10, paddingBottom: 4 },
  shot: { width: 200, height: 240, borderRadius: 20, overflow: "hidden", backgroundColor: color.line, boxShadow: shadow },
});
