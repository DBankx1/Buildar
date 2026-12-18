import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { FormSkeleton } from "@/features/projects/components/screen-skeletons";
import { loadInvite, type Invite } from "@/features/projects/repositories/project-repository";
import { TeamCard, type Row } from "@/features/team/components/team-card";
import { ErrorLine, MainButton } from "@/shared/components/form-controls";
import { Reveal } from "@/shared/components/motion";
import { SetupScreen } from "@/shared/components/setup-screen";
import { errorMessage } from "@/shared/utils/error-message";
import { auth as a, setup as t } from "@/strings";
import { radius } from "@/theme";

// Shown once, after an invited person names themselves: the project's team card with them on it.
export default function Welcome() {
  const { session, name, finishWelcome } = useAuth();
  const userId = session!.user.id;
  const [invite, setInvite] = useState<Invite | null>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // A failed load must not trap them here; Continue still works.
    loadInvite(userId).then(setInvite, (e) => { setError(errorMessage(e)); setInvite(null); });
  }, [userId]);

  if (invite === undefined) return <FormSkeleton />;

  const project = invite?.project;
  const owner = project?.owner?.name ?? "The owner";
  return (
    <SetupScreen
      caption={t.cardCaptionInvited}
      card={invite && (
        <Reveal style={styles.card}>
          <TeamCard name={owner} line={t.ownerLine(project?.owner?.city ?? null)} rows={rowsFor(invite, name ?? "")} />
        </Reveal>
      )}
      title={a.welcomeTitle(name ?? "")}
      body={invite ? `${t.welcomeBody(owner, invite.role)} ${t.roleDoes[invite.role] ?? ""}` : a.noProjects}
    >
      <ErrorLine text={error} />
      <View style={styles.push} />
      <MainButton label={invite ? a.openProject : a.continue} onPress={finishWelcome} />
    </SetupScreen>
  );
}

// Read-only card: the project, its site, and this person's own line tagged "You".
function rowsFor({ role, project }: Invite, name: string): Row[] {
  const you: Row = role === "contractor"
    ? { label: t.rowContractor, value: name, state: "current", you: true }
    : { label: t.rowRole, value: role.replace(/^./, (c) => c.toUpperCase()), state: "current", you: true };
  return [
    { label: t.rowProject, value: project.name, state: "plain" },
    { label: t.rowSite, value: project.address, state: "plain" },
    you,
  ];
}

const styles = StyleSheet.create({
  card: { borderRadius: radius },
  push: { flexGrow: 1 },
});
