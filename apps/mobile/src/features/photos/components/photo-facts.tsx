import { Check, Clock, MapPin, UserRound, type LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { StageIcon } from "@/features/projects/components/stage-icon";
import { onSite } from "@/features/site/utils/site-geo";
import { clock, day, distance } from "@/shared/utils/format";
import { sitePhotos as t } from "@/strings";
import { color } from "@/theme";

// What makes a photo evidence, read in one glance (DESIGN UI14): where it was taken first, in green or amber,
// then the server's time, the stage and who took it. Read by screen readers as one sentence.
export function PhotoFacts({ takenAt, distanceM, stage, by, byMe }: {
  takenAt: string; distanceM: number | null; stage: { name: string; position: number } | null; by: string; byMe: boolean;
}) {
  const ok = onSite(distanceM);
  const place = ok ? t.onSite : distanceM !== null ? t.farFrom(distance(distanceM)) : t.noPin;
  const time = t.takenAt(day(takenAt), clock(takenAt));
  const who = byMe ? t.takenByYou : t.takenBy(by);
  const stageName = stage?.name ?? t.noStage;
  return (
    <View style={styles.facts} accessible accessibilityLabel={[place, time, stageName, who].join(". ")}>
      <View style={[styles.place, distanceM !== null && styles.placeKnown]}>
        {ok ? <Check size={18} color={color.onPhotoOk} strokeWidth={2.8} aria-hidden />
          : <MapPin size={18} color={distanceM !== null ? color.onPhotoFar : color.onPurpleMuted} strokeWidth={2.4} aria-hidden />}
        <Text style={[styles.placeText, ok ? styles.ok : distanceM !== null ? styles.far : styles.muted]}>{place}</Text>
      </View>
      <Fact Icon={Clock} hint={t.serverTime}>{time}</Fact>
      <Fact icon={<StageIcon position={stage?.position ?? null} size={18} color={color.white} />}>{stageName}</Fact>
      <Fact Icon={UserRound}>{who}</Fact>
    </View>
  );
}

function Fact({ Icon, icon, hint, children }: { Icon?: LucideIcon; icon?: ReactNode; hint?: string; children: string }) {
  return (
    <View style={styles.row}>
      <View style={styles.icon}>{icon ?? (Icon && <Icon size={18} color={color.white} strokeWidth={2.2} aria-hidden />)}</View>
      <View style={styles.grow}>
        <Text style={styles.text}>{children}</Text>
        {hint && <Text style={styles.hint}>{hint}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  facts: { gap: 12 },
  place: { alignSelf: "flex-start", minHeight: 36, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12,
    borderRadius: 18, backgroundColor: color.onPurpleOff },
  placeKnown: { backgroundColor: color.onPhoto },
  placeText: { fontSize: 15, fontWeight: "700" },
  ok: { color: color.onPhotoOk },
  far: { color: color.onPhotoFar },
  muted: { color: color.onPurpleMuted },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  icon: { width: 24, alignItems: "center" },
  grow: { flex: 1 },
  text: { fontSize: 15, fontWeight: "600", color: color.white },
  hint: { fontSize: 12, color: color.onPurpleMuted, marginTop: 1 },
});
