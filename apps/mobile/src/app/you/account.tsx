import { ChevronLeft } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { AboutYouForm } from "@/features/account/components/about-you-form";
import { detailsError, loadOwnerDetails, saveOwnerDetails, type OwnerDetails } from "@/features/account/repositories/owner-repository";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { showPhone } from "@/features/auth/utils/phone";
import { FormSkeleton } from "@/features/projects/components/screen-skeletons";
import { ErrorLine, Label, MainButton, Note } from "@/shared/components/form-controls";
import { LockedField } from "@/shared/components/locked-field";
import { Press } from "@/shared/components/motion";
import { PurpleScreen } from "@/shared/components/purple-screen";
import { errorMessage } from "@/shared/utils/error-message";
import { backOr } from "@/shared/utils/navigation";
import { dash, you as t } from "@/strings";
import { color, type } from "@/theme";

// Account settings: the same About you form people filled in at setup, on the same purple ground. Name, phone,
// country and date of birth confirm who someone is, so once set they show locked (DESIGN UI26, migration 21).
export default function Account() {
  const { session, name } = useAuth();
  const userId = session!.user.id;
  const [saved, setSaved] = useState<OwnerDetails>();
  const [details, setDetails] = useState<OwnerDetails>();
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");

  const load = useCallback(() => {
    loadOwnerDetails(userId).then(({ details }) => { setSaved(details); setDetails(details); }, (e) => setError(errorMessage(e)));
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
    const problem = detailsError(details!);
    if (problem) return setError(problem);
    setState("saving");
    try {
      await saveOwnerDetails(userId, details!);
    } catch (e) {
      setError(errorMessage(e));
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
        <Note text={t.lockedNote} />
        <Label text={t.name} />
        <LockedField label={t.name} value={name ?? ""} lockedA11y={t.locked} />
        <Label text={t.phone} />
        <LockedField label={t.phone} value={showPhone(session!.user.phone)} lockedA11y={t.locked} />
        <AboutYouForm value={details} saved={saved} onChange={change} />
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
});
