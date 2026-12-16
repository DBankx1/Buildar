import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { ErrorLine, MainButton } from "@/components/auth-controls";
import { Reveal } from "@/components/motion";
import { FormSkeleton } from "@/components/screen-skeletons";
import { SetupScreen } from "@/components/setup-screen";
import { TeamCard, type Row } from "@/components/team-card";
import { authMessage, useAuth } from "@/lib/auth";
import { loadInvite, type Invite } from "@/lib/projects";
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
    loadInvite(userId).then(setInvite, (e) => { setError(authMessage(e)); setInvite(null); });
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
