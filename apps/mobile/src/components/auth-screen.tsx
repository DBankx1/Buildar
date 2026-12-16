import { StatusBar } from "expo-status-bar";
import type { ReactNode } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BlockMark } from "@/components/block-mark";
import { color, type } from "@/theme";

// Shared frame for the sign-in steps: purple ground, one centred column, the mark
// growing a piece per step (DESIGN UI4, surface brief for sign-in).
export function AuthScreen({ built, step, title, body, children }: {
  built: 1 | 2 | 3;
  step?: string;
  title: string;
  body?: string;
  children: ReactNode;
}) {
  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="light" />
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <ScrollView contentContainerStyle={styles.center} keyboardShouldPersistTaps="handled" bounces={false}>
          <View style={styles.column}>
            <BlockMark built={built} height={124} />
            <Text style={styles.title} accessibilityRole="header">{title}</Text>
            {body && <Text style={styles.body}>{body}</Text>}
            <View style={styles.form}>{children}</View>
            {step && <Text style={styles.step}>{step}</Text>}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.purple },
  flex: { flex: 1 },
  center: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 28, paddingVertical: 32 },
  column: { width: "100%", maxWidth: 400, alignSelf: "center", alignItems: "center" },
  step: { marginTop: 20, fontSize: type.label, color: color.onPurpleMuted, fontWeight: "600" },
  title: { marginTop: 32, fontSize: type.title, fontWeight: "700", color: color.white, textAlign: "center", letterSpacing: -0.3 },
  body: { marginTop: 8, fontSize: type.body, lineHeight: 22, color: color.onPurpleMuted, textAlign: "center", maxWidth: 320 },
  form: { marginTop: 28, width: "100%", gap: 12 },
});
