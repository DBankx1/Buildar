import { Clock, Eye, RotateCcw } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { Crossfade, EASE_OUT, Press } from "@/shared/components/motion";
import { docs as t } from "@/strings";
import { color } from "@/theme";

export type AskState = "ask" | "asked" | "declined";

// Asks the owner to see a locked paper. The label crossfades into "Asked" with scale and blur
// (UI19 rule 3) the moment it's tapped, so the answer shows before the network does.
export function AskButton({ state, paper, onPress }: { state: AskState; paper: string; onPress: () => void }) {
  const asked = state === "asked";
  return (
    <Press onPress={onPress} disabled={asked} hitSlop={4} accessibilityRole="button"
      accessibilityLabel={asked ? t.askedLabel(paper) : t.askLabel(paper)} accessibilityState={{ disabled: asked }}
      style={[styles.button, {
        backgroundColor: asked ? color.waitingBg : color.pill,
        transitionProperty: "backgroundColor", transitionDuration: 200, transitionTimingFunction: EASE_OUT,
      }]}>
      <Crossfade active={state} from={0.6} style={styles.fill} items={{
        ask: <Line Icon={Eye} text={t.ask} ink={color.purple} />,
        asked: <Line Icon={Clock} text={t.asked} ink={color.waiting} />,
        declined: <Line Icon={RotateCcw} text={t.saidNo} ink={color.purple} />,
      }} />
    </Press>
  );
}

function Line({ Icon, text, ink }: { Icon: typeof Eye; text: string; ink: string }) {
  return (
    <View style={styles.line}>
      <Icon size={14} color={ink} strokeWidth={2.4} aria-hidden />
      <Animated.Text style={[styles.text, { color: ink }]} numberOfLines={1}>{text}</Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 48, minWidth: 112, borderRadius: 24 },
  fill: { minHeight: 48 },
  line: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12 },
  text: { fontSize: 13, fontWeight: "700" },
});
