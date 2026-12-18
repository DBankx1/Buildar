import { useLocalSearchParams } from "expo-router";
import { UserPlus } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { toPhone } from "@/features/auth/utils/phone";
import { inviteContractor } from "@/features/projects/repositories/project-repository";
import { FieldError } from "@/shared/components/field-error";
import { SolidButton } from "@/shared/components/solid-button";
import { SubPage } from "@/shared/components/sub-page";
import { backOr, projectHref } from "@/shared/utils/navigation";
import { projectSetup as t } from "@/strings";
import { card, color, radius } from "@/theme";

// Once the owner's part of setup is done: invite the contractor by phone (DM18). The database refuses it earlier.
export default function Invite() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    const number = toPhone(phone);
    if (!number) return setError(t.phoneInvalid);
    setBusy(true);
    try {
      await inviteContractor(id, number);
      backOr(projectHref(id));
    } catch {
      setError(t.inviteFailed);
      setBusy(false);
    }
  }

  return (
    <SubPage backTo={projectHref(id)} title={t.invite} intro={t.inviteIntro}
      footer={<SolidButton label={t.send} Icon={UserPlus} onPress={send} busy={busy} disabled={!phone.trim()} />}>
      <View style={[card, styles.card]}>
        <Text style={styles.label} nativeID="phone">{t.phoneLabel}</Text>
        <View style={[styles.field, error && styles.fieldError]}>
          <Text style={styles.prefix} aria-hidden>+234</Text>
          <TextInput
            value={phone}
            onChangeText={(v) => { setPhone(v); setError(null); }}
            inputMode="tel"
            autoComplete="tel"
            placeholder={t.phonePlaceholder}
            placeholderTextColor={color.cement}
            accessibilityLabel={t.phoneLabel}
            accessibilityLabelledBy="phone"
            returnKeyType="send"
            onSubmitEditing={send}
            autoFocus
            maxLength={16}
            style={styles.input}
          />
        </View>
        <FieldError text={error} />
      </View>
    </SubPage>
  );
}

const styles = StyleSheet.create({
  card: { padding: 18, gap: 10 },
  label: { fontSize: 13, fontWeight: "700", color: color.cement },
  field: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14,
    borderRadius: radius + 2, borderWidth: 1.5, borderColor: color.joint, backgroundColor: color.white },
  fieldError: { borderColor: color.problem },
  prefix: { fontSize: 18, fontWeight: "600", color: color.cement },
  input: { flex: 1, minWidth: 0, alignSelf: "stretch", fontSize: 18, color: color.ink, outlineColor: "transparent" },
});
