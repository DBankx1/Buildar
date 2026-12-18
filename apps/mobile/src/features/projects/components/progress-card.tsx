import { StyleSheet, Text, View } from "react-native";
import { CourseSkeleton, StageCourse } from "@/features/projects/components/stage-course";
import type { StageStatus } from "@/features/projects/utils/progress";
import { Chip } from "@/shared/components/chip";
import { Pulse } from "@/shared/components/motion";
import { Bone, TextBone } from "@/shared/components/skeleton";
import { dash as t } from "@/strings";
import { card, color } from "@/theme";

// Where the build stands. Pulses green when a stage is approved (UI19 rule 1).
export function ProgressCard({ stage, line, waiting, statuses, courseLabel, first, next, last, approvedCount }: {
  stage: string;
  line: string;
  waiting: boolean;
  statuses: StageStatus[];
  courseLabel: string;
  first: string;
  next: string | null;
  last: string;
  approvedCount: number;
}) {
  return (
    <Pulse when={approvedCount} style={[card, styles.card]}>
      <View style={styles.row}>
        <View style={styles.grow}>
          <Text style={styles.stage} numberOfLines={1}>{stage}</Text>
          <Text style={styles.muted}>{line}</Text>
        </View>
        {waiting ? <Chip tone="waiting">{t.needsYouChip}</Chip> : <Chip tone="approved">{t.upToDate}</Chip>}
      </View>
      <StageCourse statuses={statuses} label={courseLabel} large build />
      <View style={styles.row} aria-hidden>
        <Text style={styles.small} numberOfLines={1}>{first}</Text>
        {next && <Text style={styles.small} numberOfLines={1}>{t.next(next)}</Text>}
        <Text style={styles.small} numberOfLines={1}>{last}</Text>
      </View>
    </Pulse>
  );
}

export function ProgressCardSkeleton() {
  return (
    <View style={[card, styles.card]}>
      <View style={styles.row}>
        <View style={styles.grow}>
          <TextBone size={20} w="60%" />
          <TextBone size={13} w="45%" />
        </View>
        <Bone w={96} h={28} r={14} />
      </View>
      <CourseSkeleton large />
      <TextBone size={12} w="80%" />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 18, gap: 10, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  grow: { flex: 1 },
  stage: { fontSize: 20, fontWeight: "700", color: color.ink, letterSpacing: -0.3 },
  muted: { fontSize: 13, color: color.cement, marginTop: 2 },
  small: { fontSize: 12, color: color.cement, flexShrink: 1 },
});
