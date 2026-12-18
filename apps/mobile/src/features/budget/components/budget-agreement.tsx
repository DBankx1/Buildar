import { Check, Info } from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { BudgetDeal } from "@/features/budget/components/budget-deal";
import { BudgetLineCard, type EditKind, type People } from "@/features/budget/components/budget-line";
import type { BudgetDeal as Deal } from "@/features/budget/repositories/budget-repository";
import { checkSuggestion, dealOf } from "@/features/budget/utils/budget-rules";
import { FieldError } from "@/shared/components/field-error";
import { HoldButton } from "@/shared/components/hold-button";
import { Dim } from "@/shared/components/motion";
import { SubPage } from "@/shared/components/sub-page";
import { when } from "@/shared/utils/format";
import { nairaExact } from "@/shared/utils/naira";
import { budget as t } from "@/strings";
import { color } from "@/theme";

const first = (name: string | undefined) => name?.trim().split(/\s+/)[0] ?? "";

// The budget agreement (PRODUCT D42): the deal at a glance, then every stage. Each action resolves false when
// sending failed, so the part that sent it can say so.
export function BudgetAgreement({ deal, me, startStage, onAgreeStage, onSuggest, onAsk, onAgreeBudget }: {
  deal: Deal;
  me: string;
  startStage?: string; // opened on arrival, from an update about it
  onAgreeStage: (stageId: string) => Promise<boolean>;
  onSuggest: (stageId: string, amountKobo: number, reason: string) => Promise<boolean>;
  onAsk: (stageId: string, text: string) => Promise<boolean>;
  onAgreeBudget: () => Promise<boolean>;
}) {
  const [open, setOpen] = useState<string | null>(startStage ?? null);
  const [editing, setEditing] = useState<{ stageId: string; kind: EditKind } | null>(null);
  const [holdError, setHoldError] = useState(false);
  const [attempt, setAttempt] = useState(0); // a fresh hold button after a failure

  const canAct = deal.role === "owner" || deal.role === "contractor";
  const alone = !deal.contractor;
  const budgetAgreed = !!deal.agreedAt;
  const other = !canAct ? t.them : deal.role === "contractor" ? first(deal.owner?.name) || t.theOwner : first(deal.contractor?.name) || t.someone;
  // Someone watching sees whose turn it is from the owner's side, with the turns shown as open, not theirs.
  const side = canAct ? me : deal.owner?.id ?? me;
  const realName = useCallback((id: string | null) => (id === deal.owner?.id ? first(deal.owner?.name)
    : id === deal.contractor?.id ? first(deal.contractor?.name) : ""), [deal.owner, deal.contractor]);
  const people = useMemo<People>(() => ({
    me: side, other,
    nameOf: (id) => (id === me ? t.you : realName(id)) || t.someone,
    initialOf: (id) => realName(id) || "?",
    pair: [deal.owner?.id ?? null, deal.contractor?.id ?? null],
    colourOf: (id) => (id === deal.contractor?.id ? deal.contractor.colour : deal.owner?.colour ?? null),
  }), [me, side, other, realName, deal.owner, deal.contractor]);
  const signedByMe = !!(deal.role === "owner" ? deal.signed.owner : deal.signed.contractor);
  const signedByThem = !!(deal.role === "owner" ? deal.signed.contractor : deal.signed.owner);
  const d = dealOf(deal.lines, side, budgetAgreed, signedByMe);
  const states = canAct ? d.states : d.states.map((s) => (s === "agreed" ? s : "theirs"));

  const intro = !canAct ? t.intro.viewer : budgetAgreed ? t.intro.agreed(other) : alone ? t.intro.alone
    : deal.role === "owner" ? t.intro.owner(other) : t.intro.contractor(other);
  const done = (ok: boolean) => { if (ok) setEditing(null); return ok; };

  const footer = !canAct ? undefined : (
    <Dim dim={!!editing}>
      {d.canHold ? (
        <View style={styles.foot}>
          <Text style={styles.footNote}>{signedByThem ? t.theirHold(other) : t.holdNote(other)}</Text>
          <FieldError text={holdError ? t.sendFailed : null} center />
          <HoldButton key={attempt} label={t.holdAgree(nairaExact(d.totalKobo))} doneLabel={t.agreedDone} tone="approve" Icon={Check}
            onConfirm={async () => {
              setHoldError(false);
              if (!(await onAgreeBudget())) { setHoldError(true); setAttempt((a) => a + 1); }
            }} />
        </View>
      ) : (
        <Line ok={budgetAgreed && !d.open}
          text={budgetAgreed ? (d.open ? t.openChanges(d.open) : t.agreedBoth) : alone ? t.invite
            : signedByMe ? t.waitingHold(other) : t.toGo(d.yours, d.theirs, other)} />
      )}
    </Dim>
  );

  return (
    <SubPage title={t.title} intro={intro} footer={footer}>
      <Dim dim={!!editing}>
        <BudgetDeal agreedOn={deal.agreedAt ? when(deal.agreedAt) : null} totalKobo={d.totalKobo} states={states} other={other}
          proposedKobo={d.proposedKobo} latestKobo={d.latestKobo} />
      </Dim>
      {deal.lines.map((l) => (
        <BudgetLineCard
          key={l.stageId}
          line={l}
          people={people}
          budgetAgreed={budgetAgreed}
          canAct={canAct}
          alone={alone}
          reasons={t.reasons[deal.role] ?? []}
          open={open === l.stageId}
          editing={editing?.stageId === l.stageId ? editing.kind : null}
          dim={!!editing && editing.stageId !== l.stageId}
          onToggle={() => setOpen((o) => (o === l.stageId ? null : l.stageId))}
          onEdit={(kind) => setEditing(kind ? { stageId: l.stageId, kind } : null)}
          onAgree={() => onAgreeStage(l.stageId)}
          onSuggest={async (kobo, reason) => done(await onSuggest(l.stageId, kobo, reason))}
          onAsk={async (text) => done(await onAsk(l.stageId, text))}
          checkAmount={(kobo, reason) => {
            const problem = checkSuggestion(l, side, kobo, reason, alone);
            if (!problem) return null;
            return problem === "theirAmount" ? t.problem.theirAmount(other) : problem === "noReason" ? t.problem.noReason(other) : t.problem[problem];
          }}
        />
      ))}
    </SubPage>
  );
}

function Line({ ok, text }: { ok: boolean; text: string }) {
  return (
    <View style={styles.line} accessibilityLiveRegion="polite">
      {ok ? <Check size={18} color={color.approved} strokeWidth={2.6} aria-hidden /> : <Info size={18} color={color.cement} aria-hidden />}
      <Text style={[styles.lineText, ok && styles.ok]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  foot: { gap: 10 },
  footNote: { fontSize: 14, lineHeight: 20, color: color.cement, textAlign: "center" },
  line: { flexDirection: "row", gap: 10, alignItems: "flex-start", minHeight: 48, paddingVertical: 6 },
  lineText: { flex: 1, fontSize: 14, lineHeight: 20, color: color.ink },
  ok: { color: color.approved, fontWeight: "700" },
});
