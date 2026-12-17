import { ArrowDown, ArrowUp } from "lucide-react-native";
import { useRef, useState, type ComponentRef } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { Press, Reveal } from "@/components/motion";
import { SolidButton } from "@/components/solid-button";
import { stepKobo } from "@/lib/budget-rules";
import { naira } from "@/lib/progress";
import { koboFrom, nairaDigits } from "@/lib/setup";
import { budget as t } from "@/strings";
import { color, radius } from "@/theme";

const STEPS = [-10, -5, 5, 10];

// Suggesting an amount for one stage, opened inside the stage's card (UI19 rules 2 and 5). The amount says how
// far it moves from the one it answers; quick ±% steps and reason chips save typing on site (rule 9: four of each).
// `check` returns the plain-words problem, or null; `onSend` resolves false when sending failed.
export function AmountEditor({ stage, other, baseKobo, startKobo, reasons, check, onSend, onCancel }: {
  stage: string;
  other: string;
  baseKobo: number;
  startKobo: number;
  reasons: string[];
  check: (amountKobo: number, reason: string) => string | null;
  onSend: (amountKobo: number, reason: string) => Promise<boolean>;
  onCancel: () => void;
}) {
  const [kobo, setKobo] = useState(startKobo);
  const [reason, setReason] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const why = useRef<ComponentRef<typeof TextInput>>(null);
  const move = kobo - baseKobo;

  async function send() {
    const problem = check(kobo, reason);
    if (problem) return setError(problem);
    setError(null);
    setBusy(true);
    if (!(await onSend(kobo, reason.trim()))) { setBusy(false); setError(t.sendFailed); }
  }

  return (
    <Reveal ground={color.white} style={styles.editor}>
      <Text style={styles.label} nativeID={`amount-${stage}`}>{t.amountFor(stage)}</Text>
      <View style={styles.money}>
        <Text style={styles.currency} aria-hidden>₦</Text>
        <TextInput value={kobo ? nairaDigits(kobo) : ""} onChangeText={(v) => { setKobo(koboFrom(v)); setError(null); }}
          inputMode="numeric" autoFocus selectTextOnFocus accessibilityLabelledBy={`amount-${stage}`} accessibilityLabel={t.amountFor(stage)}
          style={styles.moneyInput} />
      </View>
      <View style={styles.move} accessibilityLiveRegion="polite">
        {move > 0 ? <ArrowUp size={14} color={color.waiting} aria-hidden /> : move < 0 ? <ArrowDown size={14} color={color.approved} aria-hidden /> : null}
        <Text style={styles.moveText}>
          {!kobo ? "" : move > 0 ? t.moveMore(naira(move), naira(baseKobo)) : move < 0 ? t.moveLess(naira(-move), naira(baseKobo)) : t.moveSame}
        </Text>
      </View>
      <View style={styles.chips}>
        {STEPS.map((p) => (
          <View key={p} style={styles.grow}>
            <Press onPress={() => { setKobo(stepKobo(baseKobo, p)); setError(null); }}
              accessibilityRole="button" accessibilityLabel={t.percentLabel(p)} style={styles.step}>
              <Text style={styles.stepText}>{t.percent(p)}</Text>
            </Press>
          </View>
        ))}
      </View>

      <Text style={styles.label}>{t.why}</Text>
      <View style={styles.reasons}>
        {reasons.map((r) => (
          <Press key={r} onPress={() => { setPicked(r === picked ? null : r); if (r !== picked && !reason.trim()) setReason(`${r}. `); setError(null); why.current?.focus(); }}
            accessibilityRole="button" accessibilityState={{ selected: r === picked }}
            style={[styles.reason, r === picked && styles.reasonOn]}>
            <Text style={[styles.reasonText, r === picked && styles.reasonTextOn]}>{r}</Text>
          </Press>
        ))}
      </View>
      <TextInput ref={why} value={reason} onChangeText={(v) => { setReason(v); setError(null); }} multiline maxLength={1000}
        placeholder={t.whyPlaceholder(other)} placeholderTextColor={color.cement} accessibilityLabel={t.whyLabel} style={styles.area} />
      <Actions error={error} busy={busy} send={t.sendTo(other)} onSend={send} onCancel={onCancel} />
    </Reveal>
  );
}

// A question about a stage, or the answer to one.
export function MessageEditor({ label, placeholder, send, onSend, onCancel }: {
  label: string; placeholder: string; send: string;
  onSend: (text: string) => Promise<boolean>;
  onCancel: () => void;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function go() {
    if (!text.trim()) return setError(t.problem.noText);
    setError(null);
    setBusy(true);
    if (!(await onSend(text.trim()))) { setBusy(false); setError(t.sendFailed); }
  }

  return (
    <Reveal ground={color.white} style={styles.editor}>
      <Text style={styles.label}>{label}</Text>
      <TextInput value={text} onChangeText={(v) => { setText(v); setError(null); }} multiline autoFocus maxLength={1000}
        placeholder={placeholder} placeholderTextColor={color.cement} accessibilityLabel={label} style={styles.area} />
      <Actions error={error} busy={busy} send={send} onSend={go} onCancel={onCancel} />
    </Reveal>
  );
}

function Actions({ error, busy, send, onSend, onCancel }: { error: string | null; busy: boolean; send: string; onSend: () => void; onCancel: () => void }) {
  return (
    <>
      {error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
      <View style={styles.row}>
        <View style={styles.grow}><SolidButton label={send} busy={busy} onPress={onSend} /></View>
        <Press onPress={onCancel} disabled={busy} accessibilityRole="button" style={styles.ghost}>
          <Text style={styles.ghostText}>{t.cancel}</Text>
        </Press>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  editor: { gap: 10, paddingTop: 4 },
  label: { fontSize: 13, fontWeight: "700", color: color.cement },
  money: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14,
    borderRadius: radius + 2, borderWidth: 1.5, borderColor: color.purple, backgroundColor: color.white },
  currency: { fontSize: 22, fontWeight: "700", color: color.cement },
  moneyInput: { flex: 1, minWidth: 0, alignSelf: "stretch", fontSize: 24, fontWeight: "700", color: color.ink, fontVariant: ["tabular-nums"], outlineColor: "transparent" },
  move: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 20 },
  moveText: { fontSize: 13, color: color.cement },
  chips: { flexDirection: "row", gap: 8 },
  step: { minHeight: 48, borderRadius: radius, backgroundColor: color.pill, alignItems: "center", justifyContent: "center" },
  stepText: { fontSize: 14, fontWeight: "700", color: color.purple, fontVariant: ["tabular-nums"] },
  reasons: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  reason: { minHeight: 48, paddingHorizontal: 14, borderRadius: 24, borderWidth: 1.5, borderColor: color.joint, justifyContent: "center" },
  reasonOn: { borderColor: color.purple, backgroundColor: color.pill },
  reasonText: { fontSize: 14, color: color.ink },
  reasonTextOn: { color: color.purple, fontWeight: "700" },
  area: { minHeight: 88, borderRadius: radius, borderWidth: 1.5, borderColor: color.joint, backgroundColor: color.white,
    padding: 12, fontSize: 15, lineHeight: 21, color: color.ink, textAlignVertical: "top", outlineColor: "transparent" },
  error: { fontSize: 14, lineHeight: 20, color: color.problem },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  grow: { flex: 1 },
  ghost: { minHeight: 52, minWidth: 88, paddingHorizontal: 14, alignItems: "center", justifyContent: "center" },
  ghostText: { fontSize: 15, fontWeight: "700", color: color.purple },
});
