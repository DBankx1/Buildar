import { StatusBar } from "expo-status-bar";
import { StyleSheet, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { ProgressCardSkeleton } from "@/features/projects/components/progress-card";
import { ProjectCardSkeleton } from "@/features/projects/components/project-card";
import { HERO_HEIGHT } from "@/features/projects/components/project-hero";
import { SiteMapSkeleton } from "@/features/site/components/site-map";
import { Bone, Skeleton, TextBone } from "@/shared/components/skeleton";
import { color, radius, screen, shadowUp } from "@/theme";

// Whole-screen skeletons, laid out on the same spacing as the screens they stand in for.

export function HomeSkeleton() {
  const insets = useSafeAreaInsets();
  return (
    <Skeleton style={[screen, styles.page, { paddingTop: insets.top + 12 }]}>
      <StatusBar style="dark" />
      <View style={styles.hello}>
        <Bone w={48} h={48} r={24} />
        <View style={styles.grow}>
          <TextBone size={13} w="30%" />
          <TextBone size={22} w="55%" />
        </View>
        <Bone w={48} h={48} r={24} />
      </View>
      <View style={styles.heading}>
        <TextBone size={18} w="35%" />
      </View>
      <View style={styles.cards}>
        <ProjectCardSkeleton />
        <ProjectCardSkeleton />
      </View>
    </Skeleton>
  );
}

export function ProjectSkeleton() {
  const insets = useSafeAreaInsets();
  return (
    <Skeleton style={screen}>
      <StatusBar style="dark" />
      <Bone h={HERO_HEIGHT} r={0} style={styles.hero} />
      <View style={[styles.title, { paddingTop: insets.top + HERO_HEIGHT - 240 }]}>
        <TextBone size={28} w="60%" />
        <TextBone size={14} w="75%" />
      </View>
      <View style={styles.sheet}>
        <ProgressCardSkeleton />
        <Bone h={150} r={24} />
      </View>
    </Skeleton>
  );
}

export function ReviewSkeleton() {
  return (
    <Skeleton style={styles.review}>
      <View style={styles.reviewHead}>
        <TextBone size={22} w="70%" />
        <TextBone size={13} w="50%" />
      </View>
      <View style={styles.inset}><Bone h={340} r={24} /></View>
      <View style={styles.reviewHead}>
        <TextBone size={15} lines={3} />
      </View>
      <View style={[styles.inset, styles.actions]}>
        <Bone h={52} r={16} style={styles.grow} />
        <Bone h={52} r={16} style={styles.grow} />
      </View>
    </Skeleton>
  );
}

// Sign-in, setup and account forms on purple: a heading, three labelled fields and the main button.
export function FormSkeleton() {
  return (
    <SafeAreaView style={styles.purple}>
      <StatusBar style="light" />
      <Skeleton tone="purple" style={styles.form}>
        <TextBone size={22} w="60%" />
        <TextBone size={15} lines={2} />
        {Array.from({ length: 3 }, (_, i) => (
          <View key={i} style={styles.field}>
            <TextBone size={13} w="30%" />
            <Bone h={56} r={radius} />
          </View>
        ))}
        <Bone h={56} r={radius} style={styles.button} />
      </Skeleton>
    </SafeAreaView>
  );
}

// A page pushed over the dashboard (SubPage): back button, large title, intro, then a few cards.
export function SubPageSkeleton() {
  const insets = useSafeAreaInsets();
  return (
    <View style={screen}>
      <StatusBar style="dark" />
      <Skeleton style={[styles.page, { paddingTop: insets.top + 8 }]}>
        <Bone w={48} h={48} r={24} />
        <View style={styles.intro}>
          <TextBone size={30} w="65%" />
          <TextBone size={15} lines={2} />
        </View>
        <View style={styles.cards}>
          {[120, 150, 150].map((h, i) => <Bone key={i} h={h} r={24} />)}
        </View>
      </Skeleton>
    </View>
  );
}

// The budget agreement: back button, title, intro, the deal card, then a column of stage rows.
export function BudgetSkeleton() {
  const insets = useSafeAreaInsets();
  return (
    <View style={screen}>
      <StatusBar style="dark" />
      <Skeleton style={[styles.page, { paddingTop: insets.top + 8 }]}>
        <Bone w={48} h={48} r={24} />
        <View style={styles.intro}>
          <TextBone size={30} w="40%" />
          <TextBone size={15} lines={2} />
        </View>
        <View style={styles.cards}>
          <Bone h={220} r={24} />
          {[0, 1, 2, 3, 4].map((i) => <Bone key={i} h={84} r={24} />)}
        </View>
      </Skeleton>
    </View>
  );
}

// Marking the site: the map, the back button and title on top, and the sheet at the bottom.
export function SiteSkeleton() {
  const insets = useSafeAreaInsets();
  return (
    <Skeleton style={screen}>
      <StatusBar style="dark" />
      <SiteMapSkeleton />
      <View style={[styles.siteTop, { top: insets.top + 6 }]}>
        <Bone w={48} h={48} r={24} style={styles.onMap} />
        <Bone h={48} r={24} style={[styles.grow, styles.onMap]} />
      </View>
      <View style={[styles.siteSheet, { bottom: insets.bottom + 10 }]}>
        <TextBone size={18} w="55%" />
        <TextBone size={14} w="80%" />
        <Bone h={52} r={16} style={styles.button} />
      </View>
    </Skeleton>
  );
}

const styles = StyleSheet.create({
  siteTop: { position: "absolute", left: 12, right: 12, flexDirection: "row", gap: 8 },
  onMap: { backgroundColor: color.white },
  siteSheet: { position: "absolute", left: 10, right: 10, borderRadius: 28, padding: 16, gap: 8, backgroundColor: color.white, boxShadow: shadowUp },
  page: { paddingHorizontal: 20, gap: 22 },
  hello: { flexDirection: "row", alignItems: "center", gap: 12 },
  grow: { flex: 1 },
  heading: { marginTop: 4 },
  cards: { gap: 14 },
  hero: { position: "absolute", top: 0, left: 0 },
  title: { paddingHorizontal: 20, gap: 4 },
  intro: { gap: 6 },
  sheet: { marginTop: 22, borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingTop: 16, paddingHorizontal: 20, gap: 14,
    flex: 1, backgroundColor: color.ground, boxShadow: shadowUp },
  review: { flex: 1, backgroundColor: color.ground, paddingTop: 20, gap: 16 },
  reviewHead: { paddingHorizontal: 20 },
  inset: { marginHorizontal: 20 },
  actions: { flexDirection: "row", gap: 10, marginTop: "auto", marginBottom: 32 },
  purple: { flex: 1, backgroundColor: color.purple },
  form: { padding: 24, gap: 14 },
  field: { gap: 6 },
  button: { marginTop: 10 },
});
