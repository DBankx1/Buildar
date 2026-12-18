import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Dim, Press } from "@/shared/components/motion";
import { PurpleScreen } from "@/shared/components/purple-screen";
import { setup as t } from "@/strings";
import { color, type } from "@/theme";

// Frame for owner setup and the invited welcome: back arrow, the team card, then the step.
// `dim` steps the card and heading back while the person works on one thing (UI19 rule 6).
export function SetupScreen({ onBack, caption, card, title, body, children, dim = false }: {
  onBack?: () => void; caption: string; card: ReactNode; title: string; body?: string; children: ReactNode; dim?: boolean;
}) {
  return (
    <PurpleScreen contentStyle={styles.content} columnStyle={styles.column}>
      <View style={styles.bar}>
        {onBack && (
          <Press onPress={onBack} accessibilityRole="button" accessibilityLabel={t.back} hitSlop={4} style={styles.back}>
            <Text style={styles.arrow} importantForAccessibility="no">←</Text>
          </Press>
        )}
      </View>
      <Dim dim={dim}>
        <Text style={styles.caption}>{caption}</Text>
        {card}
        <Text style={styles.title} accessibilityRole="header">{title}</Text>
        {body && <Text style={styles.body}>{body}</Text>}
      </Dim>
      <View style={styles.form}>{children}</View>
    </PurpleScreen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 24, paddingBottom: 28 },
  column: { flexGrow: 1, maxWidth: 440 },
  bar: { height: 56, justifyContent: "center", marginLeft: -12 },
  back: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  arrow: { color: color.white, fontSize: 24 },
  caption: { fontSize: type.label, color: color.onPurpleMuted, marginBottom: 8 },
  title: { marginTop: 24, fontSize: type.title, fontWeight: "700", color: color.white, letterSpacing: -0.3 },
  body: { marginTop: 8, fontSize: type.body, lineHeight: 22, color: color.onPurpleMuted },
  form: { flexGrow: 1, marginTop: 20, gap: 12 },
});
