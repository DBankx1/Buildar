import { Image } from "expo-image";
import { Check, MapPin } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, type SharedValue } from "react-native-reanimated";
import { SitePlaceholder } from "@/features/site/components/site-placeholder";
import { Chip } from "@/shared/components/chip";
import { signedImage } from "@/shared/utils/signed-image";
import { color, photoFade } from "@/theme";

export const HERO_HEIGHT = 420;

// The newest site photo behind the top of a project. It drifts at half speed as the sheet scrolls
// over it and stretches when pulled down past the top (UI19 rule 4); both on the UI thread.
export function ProjectHero({ photoUrl, photoLabel, scrollY }: { photoUrl: string | null; photoLabel: string; scrollY: SharedValue<number> }) {
  const reduced = useReducedMotion();
  const drift = useAnimatedStyle(() => {
    if (reduced) return {};
    const y = scrollY.get();
    return { transform: [{ translateY: y > 0 ? y * 0.45 : y }, { scale: y < 0 ? 1 + -y / HERO_HEIGHT : 1 }] };
  });

  return (
    <View style={styles.hero} pointerEvents="none">
      <Animated.View style={[StyleSheet.absoluteFill, styles.origin, drift]}>
        {photoUrl
          ? <Image source={signedImage(photoUrl)} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} alt={photoLabel}
              accessible accessibilityRole="image" accessibilityLabel={photoLabel} />
          : <SitePlaceholder label={photoLabel} />}
      </Animated.View>
      <View style={[StyleSheet.absoluteFill, styles.fade]} />
    </View>
  );
}

// The name, address and newest stamp, set over the photo and scrolling with the page.
export function HeroTitle({ name, address, stamp }: { name: string; address: string | null; stamp: string | null }) {
  return (
    <View style={styles.title}>
      <Text style={styles.name} accessibilityRole="header">{name}</Text>
      {address && (
        <View style={styles.where}>
          <MapPin size={15} color={color.white} aria-hidden />
          <Text style={styles.address} numberOfLines={1}>{address}</Text>
        </View>
      )}
      {stamp && <Chip tone="photo" icon={<Check size={14} color={color.white} strokeWidth={2.6} aria-hidden />}>{stamp}</Chip>}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { position: "absolute", top: 0, left: 0, right: 0, height: HERO_HEIGHT, overflow: "hidden" },
  origin: { transformOrigin: "top" },
  fade: { experimental_backgroundImage: photoFade },
  title: { paddingHorizontal: 20, gap: 8 },
  name: { color: color.white, fontSize: 28, fontWeight: "700", letterSpacing: -0.6, lineHeight: 32 },
  where: { flexDirection: "row", alignItems: "center", gap: 5 },
  address: { color: color.white, fontSize: 14, flexShrink: 1 },
});
