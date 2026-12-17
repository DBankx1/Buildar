import { MessageSquare, UserCheck, X } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import Animated from "react-native-reanimated";
import { HoldButton } from "@/components/hold-button";
import { Dim, GROW, Press, Reveal } from "@/components/motion";
import { SolidButton } from "@/components/solid-button";
import type { Decision } from "@/lib/document-rules";
import { docs as t } from "@/strings";
import { color } from "@/theme";

// The contractor's decision on a drawing (PRODUCT D41). Approving and rejecting can't be taken back, so both
// are holds, the reject one longer because it sends work back. "Ask for changes" opens a note in this same
// card (UI19 rule 2) and the holds step back while it's written (rule 6). `onDecide` resolves false on failure.
export function DecidePanel({ owner, version, history, onDecide }: {
  owner: string;
  version: number;
  history: { version: number; note: string }[];
  onDecide: (decision: Decision, note: string | null) => Promise<boolean>;
}) {
  const [writing, setWriting] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0); // fresh hold buttons after a failure

  async function decide(decision: Decision) {
    if (decision === "changes" && !note.trim()) return setError(t.noteNeeded);
    setError(null);
    setBusy(true);
    const ok = await onDecide(decision, decision === "changes" ? note.trim() : null);
    setBusy(false);
    if (!ok) { setError(t.failed); setAttempt((a) => a + 1); }
  }

  return (
    <Animated.View layout={GROW} style={styles.card}>
      <Text style={styles.title} accessibilityRole="header">{t.decideTitle}</Text>
      <Text style={styles.body}>{t.decideBody(owner, version)}</Text>
      {history.map((h) => <Text key={h.version} style={styles.quote}>{t.pastNote(h.version, h.note)}</Text>)}

      <Dim dim={writing}>
        <View style={styles.holds} pointerEvents={writing ? "none" : "auto"}>
          <HoldButton key={`a${attempt}`} label={t.holdApprove} doneLabel={t.approvedDone} tone="approve" Icon={UserCheck}
            onConfirm={() => decide("approved")} />
          <HoldButton key={`r${attempt}`} label={t.holdReject} doneLabel={t.rejectedDone} tone="danger" Icon={X} duration={1600}
            onConfirm={() => decide("rejected")} />
        </View>
      </Dim>

      {writing ? (
        <Reveal ground={color.askBg}>
          <Text style={styles.label} nativeID="change-note">{t.changesLabel}</Text>
          <TextInput value={note} onChangeText={setNote} multiline autoFocus maxLength={1000} placeholder={t.changesPlaceholder}
            placeholderTextColor={color.cement} accessibilityLabelledBy="change-note" style={styles.input} />
          <View style={styles.row}>
            <View style={styles.grow}><SolidButton label={t.send(owner)} busy={busy} onPress={() => decide("changes")} /></View>
            <Press onPress={() => { setWriting(false); setError(null); }} accessibilityRole="button" style={styles.ghost}>
              <Text style={styles.ghostText}>{t.cancel}</Text>
            </Press>
          </View>
        </Reveal>
      ) : (
        <Press onPress={() => setWriting(true)} accessibilityRole="button" accessibilityState={{ expanded: false }} style={styles.ask}>
          <MessageSquare size={18} color={color.purple} aria-hidden />
          <Text style={styles.ghostText}>{t.askChanges}</Text>
        </Press>
      )}
      {error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
      {!writing && <Text style={styles.hint}>{t.holdNote}</Text>}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, padding: 16, gap: 10, backgroundColor: color.askBg, borderWidth: 1, borderColor: color.askLine },
  title: { fontSize: 17, fontWeight: "800", color: color.ink },
  body: { fontSize: 14, lineHeight: 20, color: color.cement },
  quote: { fontSize: 13, lineHeight: 19, color: color.waiting, backgroundColor: color.waitingBg, borderRadius: 10, padding: 10 },
  holds: { gap: 10, marginTop: 4 },
  ask: { minHeight: 52, borderRadius: 16, borderWidth: 1.5, borderColor: color.blockLine, flexDirection: "row", gap: 8,
    alignItems: "center", justifyContent: "center" },
  label: { fontSize: 13, fontWeight: "700", color: color.cement, marginBottom: 6 },
  input: { minHeight: 96, borderRadius: 14, borderWidth: 1.5, borderColor: color.joint, backgroundColor: color.white, padding: 12,
    fontSize: 15, color: color.ink, textAlignVertical: "top" },
  row: { flexDirection: "row", gap: 8, marginTop: 10, alignItems: "center" },
  grow: { flex: 1 },
  ghost: { minHeight: 52, paddingHorizontal: 16, alignItems: "center", justifyContent: "center" },
  ghostText: { fontSize: 15, fontWeight: "700", color: color.purple },
  error: { fontSize: 14, lineHeight: 20, color: color.problem },
  hint: { fontSize: 12, color: color.cement, textAlign: "center" },
});
