import * as Haptics from "expo-haptics";
import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef } from "react";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { BudgetAgreement } from "@/features/budget/components/budget-agreement";
import { BudgetProposal } from "@/features/budget/components/budget-proposal";
import { agreeBudget, agreeStage, askAbout, loadDeal, suggestAmount } from "@/features/budget/repositories/budget-repository";
import { BudgetSkeleton } from "@/features/projects/components/screen-skeletons";
import { approveBudget } from "@/features/setup/repositories/setup-repository";
import { useUnread } from "@/features/updates/hooks/use-unread";
import { DashError } from "@/shared/components/dash-states";
import { useOnFocus } from "@/shared/hooks/use-on-focus";
import { backOr, projectHref } from "@/shared/utils/navigation";
import { budget as t, dash } from "@/strings";

// The budget: the owner proposes it, then the owner and the contractor agree it stage by stage (PRODUCT D40, D42).
// `stage` opens one stage on arrival, from an update about it.
export default function Budget() {
  const { id, stage } = useLocalSearchParams<{ id: string; stage?: string }>();
  const me = useAuth().session?.user.id ?? "";
  const { data: deal, failed, retry } = useOnFocus(useCallback(() => loadDeal(id, me), [id, me]));

  // The other person's moves arrive as events (DM38); reload in place so the page follows the conversation.
  const { version } = useUnread();
  const seen = useRef(version);
  useEffect(() => {
    if (seen.current === version) return;
    seen.current = version;
    retry();
  }, [version, retry]);

  if (!deal) return failed ? <DashError message={t.loadFailed} retry={dash.tryAgain} onRetry={retry} /> : <BudgetSkeleton />;

  // Each action reloads on success; a failure is shown by the part that sent it.
  const act = (run: () => Promise<void>) => async () => {
    try {
      await run();
      retry();
      return true;
    } catch {
      return false;
    }
  };

  if (!deal.lines.length) {
    if (deal.role !== "owner") return <DashError message={t.loadFailed} retry={dash.tryAgain} onRetry={retry} />;
    return <BudgetProposal stages={deal.stages.map((s) => s.name)} onPropose={async (amounts) => {
      try {
        await approveBudget(id, amounts);
        setTimeout(() => backOr(projectHref(id)), 700); // let the button's pulse land first (UI19 rule 1)
        return true;
      } catch {
        return false;
      }
    }} />;
  }

  return (
    <BudgetAgreement
      deal={deal}
      me={me}
      startStage={stage}
      onAgreeStage={(stageId) => act(async () => {
        await agreeStage(stageId);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      })()}
      onSuggest={(stageId, kobo, reason) => act(() => suggestAmount(stageId, kobo, reason))()}
      onAsk={(stageId, text) => act(() => askAbout(stageId, text))()}
      onAgreeBudget={() => act(() => agreeBudget(id))()}
    />
  );
}
