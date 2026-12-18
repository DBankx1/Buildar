import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { BlockMark } from "@/shared/components/block-mark";
import { PurpleScreen } from "@/shared/components/purple-screen";
import { color, type } from "@/theme";

// Frame for the sign-in steps: the mark grows a piece per step (DESIGN UI17).
export function AuthScreen({ built, step, title, body, children }: {
  built: 1 | 2 | 3;
  step?: string;
  title: string;
  body?: string;
  children: ReactNode;
}) {
  return (
    <PurpleScreen contentStyle={styles.content} columnStyle={styles.column}>
      <BlockMark built={built} height={124} />
      <Text style={styles.title} accessibilityRole="header">{title}</Text>
      {body && <Text style={styles.body}>{body}</Text>}
      <View style={styles.form}>{children}</View>
      {step && <Text style={styles.step}>{step}</Text>}
    </PurpleScreen>
  );
}

const styles = StyleSheet.create({
  content: { justifyContent: "center", paddingHorizontal: 28, paddingVertical: 32 },
  column: { maxWidth: 400, alignItems: "center" },
  step: { marginTop: 20, fontSize: type.label, color: color.onPurpleMuted, fontWeight: "600" },
  title: { marginTop: 32, fontSize: type.title, fontWeight: "700", color: color.white, textAlign: "center", letterSpacing: -0.3 },
  body: { marginTop: 8, fontSize: type.body, lineHeight: 22, color: color.onPurpleMuted, textAlign: "center", maxWidth: 320 },
  form: { marginTop: 28, width: "100%", gap: 12 },
});
