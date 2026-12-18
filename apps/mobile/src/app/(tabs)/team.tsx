import { useCallback } from "react";
import { PersonRow, PersonRowSkeleton } from "@/components/person-row";
import { TabPage } from "@/components/tab-page";
import { useAuth } from "@/lib/auth";
import { listTeam, type Teammate } from "@/lib/team";
import { useOnFocus } from "@/lib/use-on-focus";
import { team as t, updates } from "@/strings";

// "Contractor on Lekki duplex", or "Contractor on 2 projects" when it's the same role everywhere.
function roles(p: Teammate) {
  const label = (role: string) => updates.role[role] ?? role;
  const kinds = [...new Set(p.roles.map((r) => r.role))];
  if (kinds.length === 1 && p.roles.length > 1) return t.roleOnMany(label(kinds[0]), p.roles.length);
  return p.roles.map((r) => t.roleOn(label(r.role), r.project)).join("\n");
}

// Team: everyone on your projects, once each.
export default function Team() {
  const { session } = useAuth();
  const me = session?.user.id ?? "";
  const { data, failed, retry } = useOnFocus(useCallback(() => listTeam(me), [me]));
  return (
    <TabPage
      placeholder={<PersonRowSkeleton />}
      title={t.title}
      items={data}
      failed={failed}
      failedText={t.loadFailed}
      emptyText={t.empty}
      onRetry={retry}
      renderItem={(p) => <PersonRow name={p.name} colour={p.colour} detail={roles(p)} />}
    />
  );
}
