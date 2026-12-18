import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { BackHandler, StyleSheet, View } from "react-native";
import { AboutYouForm } from "@/features/account/components/about-you-form";
import { detailsError, emptyDetails, loadOwnerDetails, saveOwnerDetails, type OwnerDetails } from "@/features/account/repositories/owner-repository";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { FormSkeleton } from "@/features/projects/components/screen-skeletons";
import { saveProject } from "@/features/projects/repositories/project-repository";
import { SiteSearch } from "@/features/site/components/site-search";
import type { Place } from "@/features/site/repositories/places-repository";
import { TeamCard, type Row } from "@/features/team/components/team-card";
import { ErrorLine, Field, Label, MainButton } from "@/shared/components/form-controls";
import { SetupScreen } from "@/shared/components/setup-screen";
import { errorMessage } from "@/shared/utils/error-message";
import { setup as t } from "@/strings";

enum Step { About, Name, Site, Invite } // Invite: points on to project setup, where the invite now happens

// Owner setup (DESIGN UI18): About you (once per person), name the project, pick the site address,
// then invite. One route, so the team card stays put while the step under it changes.
export default function NewProject() {
  const { session, name } = useAuth();
  const userId = session!.user.id;
  const [first, setFirst] = useState<Step>(); // undefined while loading; Name when About you is done
  const [step, setStep] = useState(Step.About);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<OwnerDetails>(emptyDetails);
  const [projectName, setProjectName] = useState("");
  const [projectId, setProjectId] = useState<string | null>(null);
  const [site, setSite] = useState<Place | null>(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    loadOwnerDetails(userId).then(
      ({ details, complete }) => {
        setDetails(details);
        setFirst(complete ? Step.Name : Step.About);
        setStep(complete ? Step.Name : Step.About);
      },
      () => setFirst(Step.About), // can't read them: ask again rather than block setup
    );
  }, [userId]);

  const go = useCallback((next: Step) => { setError(null); setStep(next); }, []);
  const canStepBack = first !== undefined && step > first;

  // Android Back steps back through setup before leaving it.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!canStepBack) return false;
      go(step - 1);
      return true;
    });
    return () => sub.remove();
  }, [canStepBack, step, go]);

  // Runs a save, shows its error in plain words, and moves on when it worked.
  async function run(save: () => Promise<void>, next: Step) {
    setBusy(true);
    try {
      await save();
      go(next);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function saveAbout() {
    const problem = detailsError(details);
    if (problem) return setError(problem);
    return run(() => saveOwnerDetails(userId, details), Step.Name);
  }

  function saveName() {
    // Coming back from the invite step to rename updates the project already made.
    if (!projectId) return go(Step.Site);
    return run(async () => { await saveProject(projectId, projectName); }, Step.Invite);
  }

  function saveSite() {
    if (!site) return;
    return run(async () => setProjectId(await saveProject(projectId, projectName, site)), Step.Invite);
  }

  if (first === undefined) return <FormSkeleton />;

  const rows: Row[] = [
    row(t.rowProject, projectName.trim(), Step.Name, step, go),
    row(t.rowSite, site?.address, Step.Site, step, go),
    { label: t.rowContractor, value: t.inviteNow, state: step === Step.Invite ? "wait" : "next" },
  ];
  const countryLabel = t.countries.find((c) => c.code === details.country)?.label;
  const frame = {
    onBack: canStepBack ? () => go(step - 1) : router.canGoBack() ? router.back : undefined,
    caption: t.cardCaption,
    card: <TeamCard name={name ?? ""} line={t.ownerLine(details.city.trim() || countryLabel || null)} ownerCurrent={step === Step.About} rows={rows} />,
  };

  switch (step) {
    case Step.About:
      return (
        <SetupScreen {...frame} title={t.aboutTitle} body={t.aboutBody}>
          <AboutYouForm value={details} onChange={(patch) => { setDetails((d) => ({ ...d, ...patch })); setError(null); }} />
          <ErrorLine text={error} />
          <MainButton label={t.continue} onPress={saveAbout} busy={busy}
            disabled={!details.email.trim() || !details.country || !details.city.trim()} />
        </SetupScreen>
      );
    case Step.Name:
      return (
        <SetupScreen {...frame} title={t.projectTitle} body={t.projectBody}>
          <Label text={t.projectLabel} />
          <Field value={projectName} onChangeText={setProjectName} placeholder={t.projectPlaceholder} accessibilityLabel={t.projectLabel}
            autoCapitalize="sentences" maxLength={80} returnKeyType="next" onSubmitEditing={() => projectName.trim() && saveName()} autoFocus />
          <ErrorLine text={error} />
          <View style={styles.push} />
          <MainButton label={t.continue} onPress={saveName} busy={busy} disabled={!projectName.trim()} />
        </SetupScreen>
      );
    case Step.Site:
      return (
        <SetupScreen {...frame} title={t.siteTitle} body={t.siteBody} dim={searching}>
          <SiteSearch picked={site} onPick={setSite} onSearching={setSearching} />
          <ErrorLine text={error} />
          <View style={styles.push} />
          <MainButton label={t.continue} onPress={saveSite} busy={busy} disabled={!site} />
        </SetupScreen>
      );
    case Step.Invite:
      return (
        <SetupScreen {...frame} title={t.inviteTitle} body={t.inviteBody}>
          <View style={styles.push} />
          {/* The contractor is invited from setup, once the budget and papers are in (PRODUCT D40). */}
          <MainButton label={t.done} onPress={() => projectId && router.replace({ pathname: "/project/[id]", params: { id: projectId } })} />
        </SetupScreen>
      );
  }
}

// A card line for a step: done (tap to change), current, or still to come.
function row(label: string, value: string | undefined, own: Step, step: Step, go: (s: Step) => void): Row {
  if (step > own) return { label, value, state: "done", onPress: () => go(own) };
  return { label, value, state: step === own ? "current" : "next" };
}

const styles = StyleSheet.create({
  push: { flexGrow: 1, minHeight: 8 }, // keeps the main button at the bottom, near the thumb (UI19 rule 8)
});
