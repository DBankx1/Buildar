import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { Check } from "lucide-react-native";
import { useCallback, useState } from "react";
import { StyleSheet, Text } from "react-native";
import { DashError } from "@/components/dash-states";
import { FileRow } from "@/components/file-row";
import { HoldButton } from "@/components/hold-button";
import { SubPageSkeleton } from "@/components/screen-skeletons";
import { SubPage } from "@/components/sub-page";
import { listDocuments, openDocument, type Doc } from "@/lib/documents";
import { when } from "@/lib/progress";
import { SECTIONS } from "@/lib/setup";
import { approveDrawings } from "@/lib/setup-data";
import { dash, projectSetup as t } from "@/strings";
import { color } from "@/theme";
import { backOr, projectHref } from "@/lib/navigation";

// The contractor's first job: open the owner's drawings, then hold to approve them, which finishes setup (PRODUCT D40).
// Changes or a rejection are asked from each drawing's page in the Documents tab (PRODUCT D41).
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
        {error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
        {drawings.length > 0 && <HoldButton key={attempt} label={t.holdDrawings} tone="primary" Icon={Check} onConfirm={approve} />}
      </>
    }>
      {drawings.length === 0 && <Text style={styles.muted}>{t.noDrawings}</Text>}
      {drawings.map((d) => (
        <FileRow key={d.id} name={t.slot[d.type].name} meta={t.drawingMeta(d.name, when(d.addedAt))} label={t.openFile(t.slot[d.type].name)}
          onPress={() => openDocument(d).catch(() => setError(t.openFailed))} />
      ))}
    </SubPage>
  );
}

const styles = StyleSheet.create({
  error: { fontSize: 14, lineHeight: 20, color: color.problem, textAlign: "center" },
  muted: { fontSize: 15, color: color.cement },
});
