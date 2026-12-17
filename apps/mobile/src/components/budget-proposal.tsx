import { Check } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { BudgetSplit } from "@/components/budget-split";
import { HoldButton } from "@/components/hold-button";
import { SolidButton } from "@/components/solid-button";
import { SubPage } from "@/components/sub-page";
import { splitBudget } from "@/lib/setup";
import { budget as b, projectSetup as t } from "@/strings";
import { color } from "@/theme";

const sum = (n: number[]) => n.reduce((a, x) => a + x, 0);

// The owner's proposal (setup step 1): one total, its split by stage, and a hold to propose it (PRODUCT D40, D42).
// `onPropose` resolves false when saving failed.
export function BudgetProposal({ stages, onPropose }: { stages: string[]; onPropose: (amountsKobo: number[]) => Promise<boolean> }) {
  const [total, setTotal] = useState(0);
  const [lines, setLines] = useState<number[]>(() => stages.map(() => 0));
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0); // a fresh hold button after a failure
  const ready = total > 0 && sum(lines) === total;

  const footer = (
    <>
      {error && <Text style={styles.error} accessibilityRole="alert">{b.proposeFailed}</Text>}
      {ready
        ? <HoldButton key={attempt} label={b.holdPropose} doneLabel={b.proposed} tone="primary" Icon={Check}
            onConfirm={async () => { setError(false); if (!(await onPropose(lines))) { setError(true); setAttempt((a) => a + 1); } }} />
        : <SolidButton label={b.holdPropose} onPress={() => {}} disabled />}
      {!ready && <Text style={styles.hint}>{total ? t.hintOff : t.hintEmpty}</Text>}
    </>
  );

  return (
    <SubPage title={b.title} intro={b.proposeIntro} footer={footer}>
      <BudgetSplit
        stages={stages}
        totalKobo={total}
        linesKobo={lines}
        onTotal={(kobo) => { setTotal(kobo); setLines(splitBudget(kobo, stages)); setError(false); }}
        onLine={(i, kobo) => setLines((l) => l.map((v, j) => (j === i ? kobo : v)))}
      />
    </SubPage>
  );
}

const styles = StyleSheet.create({
  error: { fontSize: 14, lineHeight: 20, color: color.problem, textAlign: "center" },
  hint: { fontSize: 13, color: color.cement, textAlign: "center" },
});
