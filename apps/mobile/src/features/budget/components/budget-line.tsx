import { Check, ChevronDown, MessageSquare, PenLine } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { AmountEditor, MessageEditor } from "@/features/budget/components/budget-editor";
import { baseKobo, lineState, shownKobo, type BudgetLine, type BudgetNote } from "@/features/budget/utils/budget-rules";
import { Avatar } from "@/shared/components/avatar";
import { Chip, type Tone } from "@/shared/components/chip";
import { Crossfade, Dim, EASE_OUT, GROW, Press, Pulse, Reveal } from "@/shared/components/motion";
import { SolidButton } from "@/shared/components/solid-button";
import { when } from "@/shared/utils/format";
import { naira, nairaExact } from "@/shared/utils/naira";
import { budget as t } from "@/strings";
import { card, color } from "@/theme";

export type EditKind = "amount" | "message";

/** Who is who on this stage: names in the reader's words ("You"), and each person's colour. */
export type People = {
  me: string; other: string;
  nameOf: (id: string | null) => string; // "You" for the reader
  initialOf: (id: string | null) => string; // the real name, for the avatar's initial
  pair: [string | null, string | null]; // the owner and the contractor
  colourOf: (id: string | null) => string | null; // their saved avatar colour
};

// One stage of the budget agreement. Tapping it opens the same card (UI19 rule 2) onto what was said and the
// one main action; the editor opens inside it while the rest of the page steps back (rule 6). When the stage is
// agreed the two faces give way to a tick (rule 3) and the card pulses once (rule 1). Rows are opened often, so
// they only answer the press (rule 7).
export function BudgetLineCard({ line, people, budgetAgreed, canAct, alone, reasons, open, editing, dim,
  onToggle, onEdit, onAgree, onSuggest, onAsk, checkAmount }: {
  line: BudgetLine;
  people: People;
  budgetAgreed: boolean;
  canAct: boolean; // the owner or the contractor
  alone: boolean; // no contractor yet: the owner is still shaping the proposal
  reasons: string[];
  open: boolean;
  editing: EditKind | null;
  dim: boolean;
  onToggle: () => void;
  onEdit: (kind: EditKind | null) => void;
  onAgree: () => Promise<boolean>;
  onSuggest: (amountKobo: number, reason: string) => Promise<boolean>;
  onAsk: (text: string) => Promise<boolean>;
  checkAmount: (amountKobo: number, reason: string) => string | null;
}) {
  const { me, other, nameOf } = people;
  const state = lineState(line, me);
  const chip = chipOf(line, me, other, budgetAgreed, canAct);
  const shown = nairaExact(shownKobo(line, budgetAgreed));
  const proposed = line.notes.find((n) => n.kind === "proposed")?.amountKobo ?? line.amountKobo;
  const waiting = budgetAgreed && !line.agreedAt;
  const was = waiting ? t.asked(nairaExact(line.offerKobo)) : line.offerKobo !== proposed ? nairaExact(proposed) : null;
  const answering = !!line.questionBy && line.questionBy !== me;

  return (
    <Dim dim={dim}>
      <Pulse when={line.agreedAt} style={styles.pulse}>
        <Animated.View layout={GROW} style={[card, styles.card, state === "yours" && styles.yours]}>
          <Press onPress={onToggle} disabled={!!editing} accessibilityRole="button" accessibilityState={{ expanded: open }}
            accessibilityLabel={t.lineLabel(line.name, shown, chip.text)} style={styles.head}>
            <Crossfade active={line.agreedAt ? "tick" : "faces"} style={styles.meet} items={{
              faces: <Faces ids={line.offerBy === people.pair[1] ? [people.pair[1], people.pair[0]] : people.pair} people={people} />,
              tick: <View style={styles.tick}><Check size={18} color={color.white} strokeWidth={2.8} aria-hidden /></View>,
            }} />
            <View style={styles.text}>
              <Text style={styles.name}>{line.name}</Text>
              <Text style={styles.sub}>{subOf(line, nameOf, budgetAgreed, proposed)}</Text>
              <Chip tone={chip.tone}>{chip.text}</Chip>
            </View>
            <View style={styles.right}>
              <Text style={styles.amount}>{shown}</Text>
              {was && <Text style={[styles.was, !waiting && styles.struck]}>{was}</Text>}
              <Animated.View style={{ transform: [{ rotate: open ? "180deg" : "0deg" }], transitionProperty: "transform", transitionDuration: 200, transitionTimingFunction: EASE_OUT }}>
                <ChevronDown size={18} color={color.cement} aria-hidden />
              </Animated.View>
            </View>
          </Press>

          {open && (
            <Reveal ground={color.white} style={styles.body}>
              <View style={styles.thread}>
                {line.notes.map((n, i) => <Note key={i} note={n} people={people} />)}
              </View>
              {editing === "amount" ? (
                <AmountEditor stage={line.name} other={other} baseKobo={baseKobo(line)} startKobo={line.offerKobo} reasons={reasons}
                  check={checkAmount} onSend={onSuggest} onCancel={() => onEdit(null)} />
              ) : editing === "message" ? (
                <MessageEditor label={answering ? t.answerLabel : t.question(other)} placeholder={answering ? t.answerPlaceholder : t.questionPlaceholder}
                  send={t.sendTo(other)} onSend={onAsk} onCancel={() => onEdit(null)} />
              ) : !canAct ? (
                <Text style={styles.note}>{t.readOnly}</Text>
              ) : (
                <View style={styles.acts}>
                  {alone ? <Text style={styles.note}>{t.aloneNote}</Text>
                    : line.agreedAt ? <Text style={styles.note}>{budgetAgreed ? t.inForceNote : t.agreedNote}</Text>
                    : line.offerBy !== me ? <SolidButton label={t.agreeTo(nairaExact(line.offerKobo))} Icon={Check} onPress={onAgree} />
                    : <Text style={styles.note}>{t.yoursNote(nairaExact(line.offerKobo), other)}</Text>}
                  <View style={styles.links}>
                    <Link Icon={PenLine} label={line.agreedAt ? t.suggestChange : line.offerBy === me ? t.changeYours : t.suggestAnother}
                      onPress={() => onEdit("amount")} />
                    {!alone && <Link Icon={MessageSquare} label={answering ? t.answer(other) : t.ask(other)} onPress={() => onEdit("message")} />}
                  </View>
                </View>
              )}
            </Reveal>
          )}
        </Animated.View>
      </Pulse>
    </Dim>
  );
}

function chipOf(l: BudgetLine, me: string, other: string, budgetAgreed: boolean, canAct: boolean): { tone: Tone; text: string } {
  if (l.agreedAt && !(canAct && l.questionBy && l.questionBy !== me)) return { tone: "approved", text: t.chip.agreed };
  if (!canAct) return { tone: "neutral", text: t.chip.open };
  if (l.questionBy && l.questionBy !== me) return { tone: "waiting", text: t.chip.question };
  if (l.questionBy === me) return { tone: "neutral", text: t.chip.asked(other) };
  if (l.offerBy === me) return { tone: "neutral", text: t.chip.theirs(other) };
  return { tone: "waiting", text: budgetAgreed ? t.chip.change : t.chip.yours };
}

function subOf(l: BudgetLine, nameOf: People["nameOf"], budgetAgreed: boolean, proposedKobo: number) {
  const last = [...l.notes].reverse().find((n) => n.kind === "proposed" || n.kind === "suggested");
  const who = nameOf(last?.by ?? l.offerBy);
  if (l.agreedAt) return l.notes.some((n) => n.kind === "suggested") ? t.sub.changedAgreed : t.sub.agreed;
  if (budgetAgreed) return t.sub.open(who, nairaExact(l.amountKobo));
  if (!last || last.kind === "proposed") return t.sub.proposed(who);
  const d = l.offerKobo - proposedKobo;
  return t.sub.suggested(who, d === 0 ? naira(l.offerKobo) : `${d > 0 ? "+" : "−"}${naira(Math.abs(d))}`);
}

// The two people on a stage: whoever put the amount on the table first, then whoever it waits on.
function Faces({ ids, people }: { ids: (string | null)[]; people: People }) {
  return (
    <View style={styles.faces}>
      {ids.map((id, i) => <View key={i} style={i ? styles.second : null}><Avatar name={people.initialOf(id)} colour={people.colourOf(id)} size={26} /></View>)}
    </View>
  );
}

function Note({ note, people }: { note: BudgetNote; people: People }) {
  const who = people.nameOf(note.by);
  const amount = nairaExact(note.amountKobo ?? 0);
  return (
    <View style={styles.entry}>
      <Avatar name={people.initialOf(note.by)} colour={people.colourOf(note.by)} size={26} />
      <View style={styles.grow}>
        <Text style={styles.entryTitle}>{t.note[note.kind](who, amount)}</Text>
        <Text style={styles.entryWhen}>{when(note.at)}</Text>
        {note.body && <Text style={[styles.quote, note.kind === "asked" && styles.askQuote]}>{note.body}</Text>}
      </View>
    </View>
  );
}

function Link({ Icon, label, onPress }: { Icon: typeof Check; label: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} accessibilityRole="button" style={styles.link}>
      <Icon size={17} color={color.purple} aria-hidden />
      <Text style={styles.linkText}>{label}</Text>
    </Press>
  );
}

const styles = StyleSheet.create({
  pulse: { borderRadius: 24 },
  card: { padding: 14, gap: 4 },
  yours: { borderColor: color.askLine, backgroundColor: color.askBg },
  head: { flexDirection: "row", gap: 12, alignItems: "flex-start", minHeight: 56 },
  meet: { width: 44, height: 30, marginTop: 2 },
  faces: { flexDirection: "row" },
  second: { marginLeft: -10 },
  tick: { width: 30, height: 30, borderRadius: 15, backgroundColor: color.approved, alignItems: "center", justifyContent: "center" },
  text: { flex: 1, gap: 4 },
  name: { fontSize: 16, fontWeight: "700", color: color.ink },
  sub: { fontSize: 13, lineHeight: 18, color: color.cement },
  right: { alignItems: "flex-end", gap: 2 },
  amount: { fontSize: 16, fontWeight: "800", color: color.ink, fontVariant: ["tabular-nums"] },
  was: { fontSize: 12, color: color.cement, fontVariant: ["tabular-nums"] },
  struck: { textDecorationLine: "line-through" },
  body: { gap: 14, paddingTop: 12, marginTop: 8, borderTopWidth: 1, borderTopColor: color.line },
  thread: { gap: 12 },
  entry: { flexDirection: "row", gap: 10 },
  grow: { flex: 1, gap: 2 },
  entryTitle: { fontSize: 14, fontWeight: "700", color: color.ink },
  entryWhen: { fontSize: 12, color: color.cement },
  quote: { marginTop: 4, fontSize: 14, lineHeight: 20, color: color.ink, backgroundColor: color.pill, borderRadius: 10, padding: 10 },
  askQuote: { backgroundColor: color.waitingBg },
  acts: { gap: 6 },
  note: { fontSize: 14, lineHeight: 20, color: color.cement },
  links: { flexDirection: "row", flexWrap: "wrap", columnGap: 8 },
  link: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 48, paddingRight: 8 },
  linkText: { fontSize: 15, fontWeight: "700", color: color.purple },
});
