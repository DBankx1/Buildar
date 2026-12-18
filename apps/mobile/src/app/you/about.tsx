import { StyleSheet, Text, View } from "react-native";
import { Logo } from "@/shared/components/logo";
import { SubPage } from "@/shared/components/sub-page";
import { appVersion } from "@/shared/utils/version";
import { you as t } from "@/strings";
import { card, color } from "@/theme";

export default function About() {
  return (
    <SubPage title={t.about}>
      <View style={[card, styles.card]}>
        <Logo height={30} />
        <Text style={styles.body}>{t.aboutBody}</Text>
        <View style={styles.row} accessible accessibilityLabel={`${t.version} ${appVersion}`}>
          <Text style={styles.label}>{t.version}</Text>
          <Text style={styles.value}>{appVersion}</Text>
        </View>
      </View>
    </SubPage>
  );
}

const styles = StyleSheet.create({
  card: { padding: 20, gap: 16 },
  body: { fontSize: 16, lineHeight: 24, color: color.ink },
  row: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: color.line, paddingTop: 14, minHeight: 48, alignItems: "center" },
  label: { fontSize: 15, color: color.cement },
  value: { fontSize: 15, fontWeight: "700", color: color.ink, fontVariant: ["tabular-nums"] },
});
