import { useLocalSearchParams } from "expo-router";
import { Check } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, { LinearTransition, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ReviewSkeleton } from "@/features/projects/components/screen-skeletons";
import { Checklist } from "@/features/reviews/components/checklist";
import { ReviewPhotos } from "@/features/reviews/components/review-photos";
import { decide, loadReview, type Review } from "@/features/reviews/repositories/review-repository";
import { FieldError } from "@/shared/components/field-error";
import { Crossfade, EASE_OUT_FN, Press } from "@/shared/components/motion";
import { errorMessage } from "@/shared/utils/error-message";
import { when } from "@/shared/utils/format";
import { backOr, projectHref } from "@/shared/utils/navigation";
import { dash as t } from "@/strings";
import { color, radius } from "@/theme";

type Step = "look" | "changes" | "sending" | "approved";

// The owner reviews a stage: photos, the checklist, then approve or ask for changes (PRODUCT D2, D9).
// A native form sheet, so dragging it down to close and its spring come from the platform.
export default function ReviewSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const [review, setReview] = useState<Review | null>();
  const [step, setStep] = useState<Step>("look");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();

  useEffect(() => {
    let live = true;
    loadReview(id).then((r) => live && setReview(r), (e) => live && setError(errorMessage(e)));
    return () => { live = false; };
  }, [id]);

  if (review === undefined) {
    return error ? <View style={[styles.sheet, styles.center]}><Text style={styles.error} accessibilityRole="alert">{error}</Text></View> : <ReviewSkeleton />;
  }
  if (!review) return <View style={[styles.sheet, styles.center]}><Text style={styles.muted}>{t.nothingToReview}</Text></View>;

  const send = async (outcome: "approved" | "rejected") => {
    if (outcome === "rejected" && !reason.trim()) return setError(t.reasonNeeded);
    setError(undefined);
    setStep("sending");
    try {
      await decide(review, outcome, reason);
      if (outcome === "rejected") return backOr(projectHref(id));
      setStep("approved"); // the label turns into a tick, then the sheet closes (UI19 rule 3)
      setTimeout(() => backOr(projectHref(id)), reduced ? 300 : 650);
    } catch (e) {
      setError(errorMessage(e));
      setStep(outcome === "rejected" ? "changes" : "look");
    }
  };
  const busy = step === "sending" || step === "approved";

  return (
    <View style={styles.sheet}>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <View style={styles.head}>
          <Text style={styles.title} accessibilityRole="header">{review.stageName}</Text>
          <Text style={styles.muted}>{t.sentBy(review.by, when(review.sentAt))}</Text>
        </View>
        {review.photos.length > 0 && <ReviewPhotos photos={review.photos} />}
        {review.note && <Text style={styles.note}>{review.note}</Text>}
        {review.checks.length > 0 && <Checklist items={review.checks} />}
      </ScrollView>

      {/* The actions grow in place to hold the reason, so the eye never loses them (UI19 rule 2). */}
      <Animated.View layout={LinearTransition.duration(260).easing(EASE_OUT_FN)} style={[styles.actions, { paddingBottom: insets.bottom + 16 }]}>
        <FieldError text={error ?? null} />
        {step === "changes" && (
          <View style={styles.reason}>
            <Text style={styles.label} nativeID="reasonLabel">{t.reasonLabel}</Text>
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder={t.reasonPlaceholder}
              placeholderTextColor={color.cement}
              multiline
              autoFocus
              maxLength={1000}
              accessibilityLabelledBy="reasonLabel"
              accessibilityLabel={t.reasonLabel}
              style={styles.input}
            />
          </View>
        )}
        <View style={styles.row}>
          {step === "changes" ? (
            <View style={styles.grow}>
              <Press onPress={() => send("rejected")} accessibilityRole="button" style={[styles.button, styles.dark]}>
                <Text style={styles.light}>{t.sendChanges}</Text>
              </Press>
            </View>
          ) : (
            <>
              <View style={styles.flex}>
                <Press onPress={() => { setError(undefined); setStep("changes"); }} disabled={busy} accessibilityRole="button"
                  accessibilityState={{ disabled: busy }} style={[styles.button, styles.quiet]}>
                  <Text style={styles.quietText}>{t.askChanges}</Text>
                </Press>
              </View>
              <View style={styles.grow}>
                <Press onPress={() => send("approved")} disabled={busy} accessibilityRole="button"
                  accessibilityLabel={step === "approved" ? t.approved : t.approve(review.stageName)}
                  accessibilityState={{ disabled: busy, busy: step === "sending" }}
                  style={[styles.button, step === "approved" ? styles.green : styles.dark, styles.fade]}>
                  <Crossfade
                    active={step}
                    style={styles.swap}
                    items={{
                      look: <Text style={styles.light} numberOfLines={1}>{t.approveShort}</Text>,
                      changes: <Text style={styles.light} numberOfLines={1}>{t.approveShort}</Text>,
                      sending: <ActivityIndicator color={color.white} />,
                      approved: <View style={styles.done}><Check size={20} color={color.white} strokeWidth={2.6} aria-hidden /><Text style={styles.light}>{t.approved}</Text></View>,
                    }}
                  />
                </Press>
              </View>
            </>
          )}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: color.ground },
  center: { alignItems: "center", justifyContent: "center", padding: 32 },
  body: { paddingTop: 20, paddingBottom: 16, gap: 16 },
  head: { paddingHorizontal: 20, gap: 2 },
  title: { fontSize: 22, fontWeight: "700", color: color.ink, letterSpacing: -0.3 },
  muted: { fontSize: 13, color: color.cement },
  note: { fontSize: 15, color: color.ink, paddingHorizontal: 20, lineHeight: 22 },
  actions: { paddingHorizontal: 16, paddingTop: 12, gap: 10, borderTopWidth: 1, borderTopColor: color.line, backgroundColor: color.ground },
  row: { flexDirection: "row", gap: 10 },
  flex: { flex: 1 },
  grow: { flex: 1.3 },
  button: { minHeight: 52, borderRadius: 16, alignItems: "center", justifyContent: "center", paddingHorizontal: 14 },
  quiet: { backgroundColor: color.white, borderWidth: 1.5, borderColor: color.blockLine },
  quietText: { color: color.purple, fontSize: 15, fontWeight: "700" },
  dark: { backgroundColor: color.purple },
  green: { backgroundColor: color.approved },
  fade: { transitionProperty: "backgroundColor", transitionDuration: 200 },
  light: { color: color.white, fontSize: 15, fontWeight: "700" },
  swap: { alignSelf: "stretch", minHeight: 52 },
  done: { flexDirection: "row", alignItems: "center", gap: 6 },
  reason: { gap: 6 },
  label: { fontSize: 13, fontWeight: "600", color: color.ink },
  input: { minHeight: 88, borderRadius: radius, borderWidth: 1.5, borderColor: color.joint, backgroundColor: color.white,
    padding: 12, fontSize: 16, color: color.ink, textAlignVertical: "top" },
  error: { fontSize: 14, color: color.problem },
});
