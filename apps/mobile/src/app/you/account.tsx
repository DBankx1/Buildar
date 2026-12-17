import { ChevronLeft } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { AboutYouForm } from "@/components/about-you-form";
import { ErrorLine, Field, Label, MainButton, Note } from "@/components/auth-controls";
import { Press } from "@/components/motion";
import { PurpleScreen } from "@/components/purple-screen";
import { FormSkeleton } from "@/components/screen-skeletons";
import { authMessage, useAuth } from "@/lib/auth";
import { detailsError, loadOwnerDetails, saveOwnerDetails, type OwnerDetails } from "@/lib/owner";
import { showPhone } from "@/lib/phone";
import { dash, you as t } from "@/strings";
import { color, type } from "@/theme";
import { backOr } from "@/lib/navigation";

// Account settings: the same About you form people filled in at setup, on the same purple ground,
// plus their name. The phone number is how they sign in, so it is shown, not edited.
export default function Account() {
  const { session, name: savedName, saveName } = useAuth();
  const userId = session!.user.id;
  const [details, setDetails] = useState<OwnerDetails>();
  const [name, setName] = useState(savedName ?? "");
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");

  const load = useCallback(() => {
    loadOwnerDetails(userId).then(({ details }) => setDetails(details), (e) => setError(authMessage(e)));
  }, [userId]);
  useEffect(load, [load]);

  // Never show an empty form after a failed load: saving it would wipe what is stored.
  if (!details) {
    if (!error) return <FormSkeleton />;
    return (
      <PurpleScreen contentStyle={styles.content}>
        <ErrorLine text={error} />
        <MainButton label={dash.tryAgain} onPress={() => { setError(null); load(); }} />
      </PurpleScreen>
    );
  }

  async function save() {
    if (!name.trim()) return setError(t.nameNeeded);
    const problem = detailsError(details!);
    if (problem) return setError(problem);
    setState("saving");
    const failed = name.trim() !== savedName ? await saveName(name.trim(), false) : null;
    if (failed) { setError(failed); setState("idle"); return; }
    try {
      await saveOwnerDetails(userId, details!);
    } catch (e) {
      setError(authMessage(e));
      setState("idle");
      return;
    }
    setState("saved");
    setTimeout(() => backOr("/you"), 600); // long enough to read "Saved"
  }

  const change = (patch: Partial<OwnerDetails>) => { setDetails((d) => ({ ...d!, ...patch })); setError(null); };

  return (
    <PurpleScreen contentStyle={styles.content}>
      <Press onPress={() => backOr("/you")} accessibilityRole="button" accessibilityLabel={t.back} style={styles.back}>
        <ChevronLeft size={26} color={color.white} aria-hidden />
      </Press>
      <Text style={styles.title} accessibilityRole="header">{t.account}</Text>
      <View style={styles.form}>
        <Label text={t.name} />
        <Field value={name} onChangeText={(v) => { setName(v); setError(null); }} accessibilityLabel={t.name}
          autoCapitalize="words" autoComplete="name" maxLength={80} />
        <Label text={t.phone} />
        <Text style={styles.phone}>{showPhone(session!.user.phone)}</Text>
        <Note text={t.phoneNote} />
        <AboutYouForm value={details} onChange={change} />
        <ErrorLine text={error} />
        <MainButton label={state === "saved" ? t.saved : t.save} onPress={save} busy={state === "saving"}
          disabled={state === "saved" || !details.email.trim() || !details.country || !details.city.trim()} />
      </View>
    </PurpleScreen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 24, paddingBottom: 28, gap: 16 },
  back: { width: 48, height: 48, alignItems: "center", justifyContent: "center", marginLeft: -12, marginTop: 4 },
  title: { fontSize: type.title, fontWeight: "700", color: color.white, letterSpacing: -0.3 },
  form: { gap: 16, marginTop: 8 },
  phone: { fontSize: type.input, fontWeight: "600", color: color.white, fontVariant: ["tabular-nums"] },
});
