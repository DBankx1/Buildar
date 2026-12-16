import { router } from "expo-router";
import { useState } from "react";
import { AuthScreen } from "@/components/auth-screen";
import { ErrorLine, Field, MainButton } from "@/components/auth-controls";
import { authMessage } from "@/lib/auth";
import { toPhone } from "@/lib/phone";
import { supabase } from "@/lib/supabase";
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
    const { error } = await supabase.auth.signInWithOtp({ phone });
    setBusy(false);
    if (error) return setError(authMessage(error));
    router.push({ pathname: "/verify", params: { phone } });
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
