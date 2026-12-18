import { InfoList } from "@/shared/components/info-list";
import { SubPage } from "@/shared/components/sub-page";
import { you as t } from "@/strings";


// Privacy: who sees what (DM34, D26, D33, DM10). Read-only, because every rule here is the database's.
export default function Privacy() {
  return (
    <SubPage backTo="/you" title={t.privacy} intro={t.privacyIntro}>
      <InfoList rows={t.privacyRows} />
    </SubPage>
  );
}
