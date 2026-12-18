import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Check } from "lucide-react-native";
import { useCallback, useState } from "react";
import { StyleSheet, Text } from "react-native";
import { listDocuments, type Doc } from "@/features/documents/repositories/document-repository";
import { SubPageSkeleton } from "@/features/projects/components/screen-skeletons";
import { approveDrawings } from "@/features/setup/repositories/setup-repository";
import { SECTIONS } from "@/features/setup/utils/setup";
import { DashError } from "@/shared/components/dash-states";
import { FieldError } from "@/shared/components/field-error";
import { FileRow } from "@/shared/components/file-row";
import { HoldButton } from "@/shared/components/hold-button";
import { SubPage } from "@/shared/components/sub-page";
import { when } from "@/shared/utils/format";
import { backOr, projectHref } from "@/shared/utils/navigation";
import { dash, projectSetup as t } from "@/strings";
import { color } from "@/theme";

// The contractor's first job: check the owner's drawings, then hold to approve them all, which finishes setup (PRODUCT D40).
// Each row opens that drawing's page, where it can be approved, rejected or sent back with changes, as in Documents (D41).
export default function Drawings() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [drawings, setDrawings] = useState<Doc[]>();
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0); // a new hold button after a failed approval

  const load = useCallback(() => {
    let live = true;
    setFailed(false);
    listDocuments(id).then((docs) => {
      if (live) setDrawings(SECTIONS.drawings.slots.flatMap((s) => docs.get(s.type) ?? []));
    }, () => live && setFailed(true));
    return () => { live = false; };
  }, [id]);
  useFocusEffect(load);

  if (!drawings) return failed ? <DashError message={t.loadFailed} retry={dash.tryAgain} onRetry={load} /> : <SubPageSkeleton />;

  async function approve() {
    try {
      await approveDrawings(id);
      setTimeout(() => backOr(projectHref(id)), 700); // let the button's pulse land first (UI19 rule 1)
    } catch {
      setError(t.drawingsFailed);
      setAttempt((a) => a + 1);
    }
  }

  return (
    <SubPage title={t.drawingsTitle} intro={t.drawingsIntro} footer={
      <>
        <FieldError text={error} center />
        {drawings.length > 0 && <HoldButton key={attempt} label={t.holdDrawings} tone="primary" Icon={Check} onConfirm={approve} />}
      </>
    }>
      {drawings.length === 0 && <Text style={styles.muted}>{t.noDrawings}</Text>}
      {drawings.map((d) => (
        <FileRow key={d.id} name={t.slot[d.type].name} meta={t.drawingMeta(d.name, when(d.addedAt))} label={t.reviewFile(t.slot[d.type].name)}
          onPress={() => router.push({ pathname: "/project/[id]/document", params: { id, type: d.type } })} />
      ))}
    </SubPage>
  );
}

const styles = StyleSheet.create({
  muted: { fontSize: 15, color: color.cement },
});
