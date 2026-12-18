import { router } from "expo-router";
import { useState } from "react";
import { AuthScreen } from "@/features/auth/components/auth-screen";
import { sendCode as requestCode } from "@/features/auth/repositories/auth-repository";
import { toPhone } from "@/features/auth/utils/phone";
import { ErrorLine, Field, MainButton } from "@/shared/components/form-controls";
import { errorMessage } from "@/shared/utils/error-message";
import { auth as t } from "@/strings";

export default function SignIn() {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendCode() {
    const phone = toPhone(input);
    if (!phone) return setError(t.phoneInvalid);
    setBusy(true);
    setError(null);
    try {
      await requestCode(phone);
      router.push({ pathname: "/verify", params: { phone } });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthScreen built={1} step={t.step(1)} title={t.phoneTitle} body={t.phoneBody}>
      <Field
        value={input}
        onChangeText={(v) => { setInput(v); setError(null); }}
        prefix="+234"
        placeholder={t.phonePlaceholder}
        accessibilityLabel={t.phoneLabel}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        returnKeyType="send"
        onSubmitEditing={sendCode}
      />
      <ErrorLine text={error} />
      <MainButton label={t.sendCode} onPress={sendCode} busy={busy} disabled={input.replace(/\D/g, "").length < 10} />
    </AuthScreen>
  );
}
