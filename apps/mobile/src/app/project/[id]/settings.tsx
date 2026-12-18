import { useLocalSearchParams } from "expo-router";
import { StyleSheet, Text } from "react-native";
import { SubPage } from "@/shared/components/sub-page";
import { projectHref } from "@/shared/utils/navigation";
import { projectMenu as t } from "@/strings";
import { color } from "@/theme";

// Project settings, opened from the ⋮ menu on a project.
// TODO: archive and delete the project (owner only, behind a hold-to-confirm, DESIGN UI11), and other project choices.
export default function ProjectSettings() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <SubPage backTo={projectHref(id)} title={t.settings} intro={t.settingsIntro}>
      <Text style={styles.soon}>{t.settingsSoon}</Text>
    </SubPage>
  );
}

const styles = StyleSheet.create({
  soon: { fontSize: 15, lineHeight: 22, color: color.cement },
});
