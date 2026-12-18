import { Redirect, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { AuthScreen } from "@/features/auth/components/auth-screen";
import { sendCode, verifyCode } from "@/features/auth/repositories/auth-repository";
import { showPhone } from "@/features/auth/utils/phone";
import { ErrorLine, Hint, MainButton, TextLink } from "@/shared/components/form-controls";
import { errorMessage } from "@/shared/utils/error-message";
import { backOr } from "@/shared/utils/navigation";
import { auth as t } from "@/strings";
import { color, radius } from "@/theme";

const RESEND_AFTER = 60; // Supabase allows one SMS a minute per number


export default function Verify() {
  const { phone } = useLocalSearchParams<{ phone: string }>();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [wait, setWait] = useState(RESEND_AFTER);
  const input = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  async function verify(value = code) {
    if (value.length !== 6 || busy) return;
    setBusy(true);
    setError(null);
    try {
      await verifyCode(phone, value); // on success the layout moves on to your-name (new people) or home
    } catch (e) {
      setError(errorMessage(e, t.codeWrong));
      setCode("");
      input.current?.focus();
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setError(null);
    try {
      await sendCode(phone);
      setNote(t.resent);
      setWait(RESEND_AFTER);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  // Opened without a number (app restored here, or a stray link): start again from the phone step.
  if (!phone) return <Redirect href="/sign-in" />;

  return (
    <AuthScreen built={2} step={t.step(2)} title={t.codeTitle} body={t.codeBody(showPhone(phone))}>
      <Pressable onPress={() => input.current?.focus()} accessible={false}>
        <View style={styles.boxes}>
          {Array.from({ length: 6 }, (_, i) => (
            <View key={i} style={[styles.box, i === code.length && styles.current]}>
              <Text style={styles.digit} maxFontSizeMultiplier={1.5}>{code[i] ?? ""}</Text>
            </View>
          ))}
        </View>
      </Pressable>
      {/* One real input behind the boxes, so SMS autofill and paste work. */}
      <TextInput
        ref={input}
        value={code}
        onChangeText={(v) => {
          const digits = v.replace(/\D/g, "").slice(0, 6);
          setCode(digits);
          setError(null);
          if (digits.length === 6) verify(digits);
        }}
        accessibilityLabel={t.codeLabel}
        keyboardType="number-pad"
        autoComplete="sms-otp"
        textContentType="oneTimeCode"
        maxLength={6}
        autoFocus
        caretHidden
        style={styles.hidden}
      />
      <ErrorLine text={error} />
      {note && !error && <Hint text={note} />}
      <MainButton label={t.verify} onPress={() => verify()} busy={busy} disabled={code.length !== 6} />
      <TextLink label={wait > 0 ? t.resendIn(wait) : t.resend} onPress={resend} disabled={wait > 0} />
      <TextLink label={t.changeNumber} onPress={() => backOr("/sign-in")} />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  boxes: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  box: {
    flex: 1, maxWidth: 52, minHeight: 58, borderRadius: radius, backgroundColor: color.white,
    alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: color.white,
  },
  current: { borderColor: color.yellow },
  digit: { fontSize: 24, fontWeight: "700", color: color.ink, fontVariant: ["tabular-nums"] },
  hidden: { position: "absolute", opacity: 0, height: 1, width: 1 },
});
