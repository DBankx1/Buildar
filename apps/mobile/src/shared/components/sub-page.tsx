import type { Href } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ChevronLeft } from "lucide-react-native";
import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Press } from "@/shared/components/motion";
import { backOr } from "@/shared/utils/navigation";
import { you as t } from "@/strings";
import { card, color, screen } from "@/theme";

// A page pushed over the tabs (settings, notifications): back arrow, a large title, then the content.
// `footer` holds the page's main action, pinned under the scroll near the thumb (UI19 rule 8).
export function SubPage({ title, intro, children, footer, backTo = "/home" }: {
  title: string; intro?: string; children: ReactNode; footer?: ReactNode; backTo?: Href; // where back goes when nothing is behind
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={screen}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: footer ? 24 : insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
        overScrollMode="always"
      >
        <Press onPress={() => backOr(backTo)} accessibilityRole="button" accessibilityLabel={t.back} style={[card, styles.back]}>
          <ChevronLeft size={24} color={color.ink} aria-hidden />
        </Press>
        <Text style={styles.title} accessibilityRole="header">{title}</Text>
        {intro && <Text style={styles.intro}>{intro}</Text>}
        <View style={styles.body}>{children}</View>
      </ScrollView>
      {footer && <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>{footer}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20 },
  back: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  title: { marginTop: 20, fontSize: 30, fontWeight: "800", color: color.ink, letterSpacing: -0.6 },
  intro: { marginTop: 6, fontSize: 15, lineHeight: 22, color: color.cement },
  body: { marginTop: 22, gap: 14 },
  footer: { paddingHorizontal: 20, paddingTop: 12, gap: 8, borderTopWidth: 1, borderTopColor: color.line, backgroundColor: color.ground },
});
