import { router } from "expo-router";
import { useState } from "react";
import { AuthScreen } from "@/features/auth/components/auth-screen";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { wasInvited } from "@/features/projects/repositories/project-repository";
import { ErrorLine, Field, MainButton } from "@/shared/components/form-controls";
import { errorMessage } from "@/shared/utils/error-message";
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
    try {
      // Invited people see their project; everyone else sets one up.
      const invited = await wasInvited();
      const message = await saveName(value, invited);
      if (message) return setError(message);
      router.replace(invited ? "/welcome" : "/new-project");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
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
