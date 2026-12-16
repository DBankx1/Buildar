import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { AuthScreen } from "@/components/auth-screen";
import { ErrorLine, MainButton } from "@/components/auth-controls";
import { authMessage, useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { auth as t } from "@/strings";
import { color, radius, type } from "@/theme";

type Invite = { role: string; project: { name: string; profile: { name: string | null } | null } | null };

// Shown once, after a new person names themselves: which projects they were added to, and by whom.
export default function Welcome() {
  const { session, name, finishWelcome } = useAuth();
  const [invites, setInvites] = useState<Invite[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase.from("membership").select("role, project(name, profile(name))")
      .eq("user_id", session!.user.id).is("ended_at", null).neq("role", "owner")
      .then(({ data, error }) => {
        // A failed load must not read as "you have no projects"; Continue still works.
        if (error) setError(authMessage(error));
        setInvites((data as Invite[] | null) ?? []);
      });
  }, [session]);

  return (
    <AuthScreen built={3} title={t.welcomeTitle(name ?? "")}>
      {error ? <ErrorLine text={error} /> : invites === null ? null : invites.length === 0 ? (
        <Text style={styles.body}>{t.noProjects}</Text>
      ) : (
        invites.map((i, n) => (
          <View key={n} style={styles.card}>
            <Text style={styles.project}>{i.project?.name}</Text>
            <Text style={styles.detail}>{t.invitedBy(i.project?.profile?.name ?? "The owner", i.project?.name ?? "", i.role)}</Text>
          </View>
        ))
      )}
      <MainButton label={invites?.length ? t.openProject : t.continue} onPress={finishWelcome} disabled={invites === null} />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  body: { fontSize: type.body, lineHeight: 22, color: color.onPurpleMuted, textAlign: "center", marginBottom: 8 },
  card: { borderRadius: radius, borderWidth: 1, borderColor: "rgba(255,255,255,0.22)", padding: 16, gap: 4 },
  project: { fontSize: 17, fontWeight: "700", color: color.white },
  detail: { fontSize: type.body, lineHeight: 21, color: color.onPurpleMuted },
});
