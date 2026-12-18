import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Accessibility, Info, LogOut, Shield, UserRound } from "lucide-react-native";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { signOut } from "@/features/auth/repositories/auth-repository";
import { showPhone } from "@/features/auth/utils/phone";
import { Avatar } from "@/shared/components/avatar";
import { HoldButton } from "@/shared/components/hold-button";
import { SettingsRow } from "@/shared/components/settings-row";
import { appVersion } from "@/shared/utils/version";
import { you as t } from "@/strings";
import { card, color, screen } from "@/theme";

// You: who is signed in, four settings pages, and sign out behind a hold so it never happens by accident.
export default function You() {
  const { session, name, colour } = useAuth();
  const insets = useSafeAreaInsets();

  return (
    <View style={screen}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 120 }]}>
        <View style={styles.who}>
          <View style={styles.grow}>
            <Text style={styles.name} accessibilityRole="header">{name}</Text>
            {session?.user.phone && <Text style={styles.phone}>{showPhone(session.user.phone)}</Text>}
          </View>
          <Avatar name={name ?? ""} colour={colour} size={76} />
        </View>

        <View style={[card, styles.list]}>
          <SettingsRow first Icon={UserRound} title={t.account} detail={t.accountDetail} onPress={() => router.push("/you/account")} />
          <SettingsRow Icon={Shield} title={t.privacy} detail={t.privacyDetail} onPress={() => router.push("/you/privacy")} />
          <SettingsRow Icon={Accessibility} title={t.accessibility} detail={t.accessibilityDetail} onPress={() => router.push("/you/accessibility")} />
          <SettingsRow Icon={Info} title={t.about} detail={t.aboutDetail(appVersion)} onPress={() => router.push("/you/about")} />
        </View>

        <HoldButton label={t.signOut} holdingLabel={t.signingOut} Icon={LogOut} onConfirm={signOut} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, gap: 24 },
  who: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 4 },
  grow: { flex: 1 },
  name: { fontSize: 32, lineHeight: 36, fontWeight: "800", color: color.ink, letterSpacing: -0.8 },
  phone: { marginTop: 6, fontSize: 15, color: color.cement, fontVariant: ["tabular-nums"] },
  list: { paddingHorizontal: 16, paddingVertical: 2 },
});
