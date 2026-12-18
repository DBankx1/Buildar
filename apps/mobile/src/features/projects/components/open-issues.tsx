import { ShieldCheck, TriangleAlert } from "lucide-react-native";
import { useEffect, useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { LayoutAnimationConfig, useReducedMotion } from "react-native-reanimated";
import type { Issue } from "@/features/projects/types/project.types";
import { EASE_OUT, GROW, Pulse, Swap } from "@/shared/components/motion";
import { when } from "@/shared/utils/format";
import { dash as t } from "@/strings";
import { card, color } from "@/theme";

const OVERVIEW_ISSUES = 3; // the rest wait for the Issues tab
const played = new Set<string>(); // projects whose section already played its opening this session (UI19 rule 7)

// "Open issues" on Overview: the newest open issues, or an all-clear when there are none.
// The first time a project's section shows in a session its lines rise from behind their own edges (rule 5);
// when the last issue closes while you watch, the all-clear swaps in and the card pulses (rules 1 and 3).
export function OpenIssues({ projectId, issues }: { projectId: string; issues: Issue[] }) {
  const reduced = useReducedMotion();
  const [intro] = useState(() => !reduced && !played.has(projectId));
  useEffect(() => { played.add(projectId); }, [projectId]);
  const empty = issues.length === 0;
  const more = issues.length - OVERVIEW_ISSUES;

  return (
    <View>
      <View style={styles.head} accessible accessibilityRole="header"
        accessibilityLabel={empty ? t.openIssues(0) : `${t.openIssues(issues.length)}, ${issues.length}`}>
        <Text style={styles.title}>{t.openIssues(issues.length)}</Text>
        {!empty && <View style={styles.count}><Text style={styles.countText}>{issues.length}</Text></View>}
      </View>
      {/* Opening the screen shows the card as it is; only a change while it's open animates. */}
      <LayoutAnimationConfig skipEntering skipExiting>
        <Pulse when={empty} style={[card, styles.box]}>
          <Animated.View layout={GROW}>
            <Swap id={empty ? "empty" : "list"} from={0.96}>
              {empty ? <AllClear intro={intro} /> : (
                <>
                  {issues.slice(0, OVERVIEW_ISSUES).map((issue, i) => (
                    <IssueLine key={issue.id} order={i} intro={intro} divider={i > 0}
                      title={issue.title} stage={issue.stage} raised={t.raised(issue.raisedBy, when(issue.raisedAt))} />
                  ))}
                  {more > 0 && <Text style={styles.more}>{t.moreIssues(more)}</Text>}
                </>
              )}
            </Swap>
          </Animated.View>
        </Pulse>
      </LayoutAnimationConfig>
    </View>
  );
}

/** One open issue. Not pressable until the Issues tab exists. */
function IssueLine({ title, stage, raised, order, intro, divider }: {
  title: string; stage: string; raised: string; order: number; intro: boolean; divider: boolean;
}) {
  return (
    <View style={[styles.line, divider && styles.divider]} accessible accessibilityLabel={`${title}. ${stage}. ${raised}`}>
      <Animated.View style={[styles.lineInner, rise(intro, order)]}>
        <View style={styles.alert}><TriangleAlert size={20} color={color.problem} aria-hidden /></View>
        <View style={styles.grow}>
          <Text style={styles.issueTitle}>{title}</Text>
          <Text style={styles.meta}><Text style={styles.stage}>{stage}</Text>{`  ·  ${raised}`}</Text>
        </View>
      </Animated.View>
    </View>
  );
}

/** No open issues: a green shield, a ring that goes out from it once, then the words rising into place. */
function AllClear({ intro }: { intro: boolean }) {
  return (
    <View style={styles.clear}>
      <View style={styles.badgeRoom} aria-hidden>
        {intro && <Animated.View style={[styles.badge, styles.ring, RING]} />}
        <Animated.View style={[styles.badge, intro && POP]}>
          <ShieldCheck size={28} color={color.approved} strokeWidth={2.2} />
        </Animated.View>
      </View>
      <Clip><Animated.Text style={[styles.clearTitle, rise(intro, 1)]}>{t.noIssues}</Animated.Text></Clip>
      <Clip><Animated.Text style={[styles.clearBody, rise(intro, 2)]}>{t.noIssuesBody}</Animated.Text></Clip>
    </View>
  );
}

function Clip({ children }: { children: ReactNode }) {
  return <View style={styles.clip}>{children}</View>;
}

// Rule 5: content comes up from behind its own clipping edge, one line after another.
function rise(intro: boolean, order: number) {
  return intro ? {
    animationName: { from: { transform: [{ translateY: "100%" }] }, to: { transform: [{ translateY: "0%" }] } },
    animationDuration: 380, animationDelay: 120 + order * 70, animationTimingFunction: EASE_OUT, animationFillMode: "backwards" as const,
  } : undefined;
}
const POP = {
  animationName: { from: { opacity: 0, transform: [{ scale: 0.9 }] }, to: { opacity: 1, transform: [{ scale: 1 }] } },
  animationDuration: 300, animationTimingFunction: EASE_OUT, animationFillMode: "backwards" as const,
};
const RING = {
  animationName: { from: { opacity: 0.6, transform: [{ scale: 1 }] }, to: { opacity: 0, transform: [{ scale: 1.6 }] } },
  animationDuration: 700, animationDelay: 240, animationTimingFunction: EASE_OUT, animationFillMode: "both" as const,
};

const BADGE = 56;
const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 22, paddingTop: 24, paddingBottom: 10, minHeight: 48 },
  title: { fontSize: 17, fontWeight: "700", color: color.ink },
  count: { minWidth: 24, minHeight: 24, paddingHorizontal: 7, borderRadius: 12, backgroundColor: color.problemBg, alignItems: "center", justifyContent: "center" },
  countText: { fontSize: 13, fontWeight: "800", color: color.problem },
  box: { marginHorizontal: 20, overflow: "hidden" },
  line: { overflow: "hidden", paddingHorizontal: 14 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.joint },
  lineInner: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, minHeight: 68 },
  alert: { width: 40, height: 40, borderRadius: 12, backgroundColor: color.problemBg, alignItems: "center", justifyContent: "center" },
  grow: { flex: 1 },
  issueTitle: { fontSize: 15, fontWeight: "700", color: color.ink, lineHeight: 20 },
  meta: { fontSize: 13, color: color.cement, marginTop: 3, lineHeight: 18 },
  stage: { fontWeight: "700", color: color.ink },
  more: { fontSize: 13, fontWeight: "600", color: color.cement, paddingHorizontal: 14, paddingBottom: 14, paddingLeft: 66 },
  clear: { alignItems: "center", paddingHorizontal: 24, paddingTop: 24, paddingBottom: 22 },
  badgeRoom: { width: BADGE, height: BADGE, marginBottom: 14 },
  badge: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, borderRadius: 18, backgroundColor: color.approvedBg, alignItems: "center", justifyContent: "center" },
  ring: { backgroundColor: "transparent", borderWidth: 2, borderColor: color.approved },
  clip: { overflow: "hidden" },
  clearTitle: { fontSize: 16, fontWeight: "700", color: color.ink, textAlign: "center" },
  clearBody: { fontSize: 13.5, lineHeight: 19, color: color.cement, textAlign: "center", marginTop: 4, maxWidth: 260 },
});
