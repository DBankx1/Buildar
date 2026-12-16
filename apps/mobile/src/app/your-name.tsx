import { router } from "expo-router";
import { useState } from "react";
import { AuthScreen } from "@/components/auth-screen";
import { ErrorLine, Field, MainButton } from "@/components/auth-controls";
import { useAuth } from "@/lib/auth";
import { auth as t } from "@/strings";

export default function YourName() {
  const { saveName } = useAuth();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const value = name.trim().replace(/\s+/g, " ");

  async function save() {
    if (!value) return;
    setBusy(true);
    const message = await saveName(value);
    setBusy(false);
    if (message) return setError(message);
    router.replace("/welcome");
  }

  return (
    <AuthScreen built={3} step={t.step(3)} title={t.nameTitle} body={t.nameBody}>
      <Field
        value={name}
        onChangeText={(v) => { setName(v); setError(null); }}
        placeholder={t.namePlaceholder}
        accessibilityLabel={t.nameLabel}
        autoComplete="name"
        textContentType="name"
        autoCapitalize="words"
        returnKeyType="done"
        maxLength={80}
        onSubmitEditing={save}
        autoFocus
      />
      <ErrorLine text={error} />
      <MainButton label={t.nameSave} onPress={save} busy={busy} disabled={!value} />
    </AuthScreen>
  );
}
