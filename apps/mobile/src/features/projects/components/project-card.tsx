import { Image } from "expo-image";
import { Check, Clock, MapPin, TriangleAlert } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { CourseSkeleton, StageCourse } from "@/features/projects/components/stage-course";
import type { StageStatus } from "@/features/projects/utils/progress";
import { SetupFooting } from "@/features/setup/components/setup-footing";
import type { StepState } from "@/features/setup/utils/setup";
import { SitePlaceholder } from "@/features/site/components/site-placeholder";
import { Chip } from "@/shared/components/chip";
import { Faces } from "@/shared/components/faces";
import { Press } from "@/shared/components/motion";
import { Bone, TextBone } from "@/shared/components/skeleton";
import { signedImage } from "@/shared/utils/signed-image";
import { dash as t } from "@/strings";
import { cardFade, color, shadow } from "@/theme";

// A project on home: its newest site photo, where it stands, and whether it needs the owner.
export function ProjectCard(p: {
  name: string;
  address: string | null;
  photoUrl: string | null;
  photoWhen: string | null;
  stage: string;
  stageLine: string;
  percent: number;
  statuses: StageStatus[];
  courseLabel: string;
  money: string | null;
  needs: number;
  team: { name: string; colour: string | null }[];
  label: string;
  onPress: () => void;
  // While the project is being set up the card shows setup in place of the stages (PRODUCT D40).
  setup: { chip: string; waitingOnOthers: boolean; neutral: boolean; title: string; line: string; states: StepState[]; footingLabel: string } | null;
}) {
  const s = p.setup;
  return (
    <Press onPress={p.onPress} accessibilityRole="button" accessibilityLabel={p.label} style={styles.card}>
      <View style={styles.photo}>
        {p.photoUrl
          ? <Image source={signedImage(p.photoUrl)} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} alt="" />
          : <SitePlaceholder />}
        <View style={[StyleSheet.absoluteFill, styles.fade]} />
        <View style={styles.chips}>
          <Chip tone="photo">{p.photoWhen ? t.photosAt(p.photoWhen) : t.noPhotos}</Chip>
          {s
            ? <Chip tone={s.neutral ? "neutral" : "waiting"} icon={s.neutral ? undefined : s.waitingOnOthers
                ? <Clock size={14} color={color.waiting} strokeWidth={2.4} aria-hidden />
                : <TriangleAlert size={14} color={color.waiting} strokeWidth={2.4} aria-hidden />}>{s.chip}</Chip>
            : p.needs > 0
            ? <Chip tone="waiting">{t.needsChip(p.needs)}</Chip>
            : <Chip tone="approved" icon={<Check size={14} color={color.approved} strokeWidth={2.6} aria-hidden />}>{t.upToDate}</Chip>}
        </View>
        <View style={styles.name}>
          <Text style={styles.title} numberOfLines={2}>{p.name}</Text>
          {p.address && (
            <View style={styles.where}>
              <MapPin size={14} color={color.white} aria-hidden />
              <Text style={styles.address} numberOfLines={1}>{p.address}</Text>
            </View>
          )}
        </View>
      </View>
      {s ? (
        <View style={styles.body}>
          <Text style={styles.stage}>{s.title}</Text>
          <Text style={styles.muted}>{s.line}</Text>
          <SetupFooting states={s.states} label={s.footingLabel} />
          {p.team.length > 1 && <View style={[styles.row, styles.foot]}><View /><Faces people={p.team} /></View>}
        </View>
      ) : (
      <View style={styles.body}>
        <View style={styles.row}>
          <View style={styles.grow}>
            <Text style={styles.stage} numberOfLines={1}>{p.stage}</Text>
            <Text style={styles.muted}>{p.stageLine}</Text>
          </View>
          <Text style={styles.percent}>{p.percent}<Text style={styles.pc}>%</Text></Text>
        </View>
        <StageCourse statuses={p.statuses} label={p.courseLabel} />
        <View style={[styles.row, styles.foot]}>
          {p.money ? <Text style={styles.muted}>{p.money}</Text> : <View />}
          <Faces people={p.team} />
        </View>
      </View>
      )}
    </Press>
  );
}

// The card while projects load, on the card's own frame. Use inside a <Skeleton>.
export function ProjectCardSkeleton() {
  return (
    <View style={styles.card}>
      <Bone h={200} r={0} />
      <View style={styles.body}>
        <View style={styles.row}>
          <View style={styles.grow}>
            <TextBone size={16} w="55%" />
            <TextBone size={13} w="40%" />
          </View>
          <Bone w={52} h={30} />
        </View>
        <CourseSkeleton />
        <View style={[styles.row, styles.foot]}>
          <TextBone size={13} w="45%" />
          <Bone w={28} h={28} r={14} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 26, overflow: "hidden", backgroundColor: color.white, boxShadow: shadow },
  photo: { minHeight: 200, justifyContent: "space-between" },
  fade: { experimental_backgroundImage: cardFade },
  chips: { flexDirection: "row", justifyContent: "space-between", gap: 8, padding: 14 },
  name: { padding: 18, paddingTop: 0, gap: 4 },
  title: { color: color.white, fontSize: 21, fontWeight: "700", letterSpacing: -0.3 },
  where: { flexDirection: "row", alignItems: "center", gap: 4 },
  address: { color: color.white, fontSize: 13, flexShrink: 1 },
  body: { padding: 18, paddingTop: 16, gap: 8 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  grow: { flex: 1 },
  stage: { fontSize: 16, fontWeight: "700", color: color.ink },
  muted: { fontSize: 13, color: color.cement },
  percent: { fontSize: 28, fontWeight: "700", color: color.purple, letterSpacing: -0.5, fontVariant: ["tabular-nums"] },
  pc: { fontSize: 14 },
  foot: { marginTop: 2 },
});
