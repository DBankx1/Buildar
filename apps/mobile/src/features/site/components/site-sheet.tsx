import { BadgeCheck, LocateFixed, TriangleAlert } from "lucide-react-native";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import Animated, { type SharedValue } from "react-native-reanimated";
import { LiveText } from "@/shared/components/live-text";
import { Crossfade, Dim, EASE_OUT, GROW, Press, Pulse, Reveal } from "@/shared/components/motion";
import { SolidButton } from "@/shared/components/solid-button";
import { site as t } from "@/strings";
import { card, color } from "@/theme";

export type SheetMode = "edit" | "saved" | "view";

// The card under the site map: one element that grows to hold a warning or the saved state (UI19 rule 2).
// The coordinates and distance follow the pin with no motion (rule 7); while the map is held only the
// actions step back, so the readout stays in view (rule 6). One main action at the bottom (rules 8 and 9).
export function SiteSheet({ mode, coords, distance, past, note, alert, dim, locating, saving, canConfirm, onLocate, onConfirm, onBack, onMoveAgain }: {
  mode: SheetMode;
  coords: SharedValue<string> | null; // null: nothing to read out yet
  distance: SharedValue<string> | null; // null: no address to measure from
  past: boolean;
  note: string | null; // where the pin came from, or who marked it
  alert: string | null;
  dim: boolean;
  locating: boolean;
  saving: boolean;
  canConfirm: boolean;
  onLocate: () => void;
  onConfirm: () => void;
  onBack: () => void;
  onMoveAgain: () => void;
}) {
  return (
    <Animated.View layout={GROW}>
      <Pulse when={mode === "saved"} style={[card, styles.sheet]}>
        {alert && (
          <Reveal key={alert} ground={color.white} style={styles.alertWrap}>
            <View style={styles.alert} accessibilityRole="alert">
              <TriangleAlert size={16} color={color.problem} aria-hidden />
              <Text style={styles.alertText}>{alert}</Text>
            </View>
          </Reveal>
        )}
        <Text style={styles.lab}>{t.location}</Text>
        {coords && <LiveText text={coords} style={styles.coords} />}
        {(distance || note) && (
          <View style={styles.row}>
            {distance && (
              <Animated.View style={[styles.chip, { backgroundColor: past ? color.problemBg : color.pill,
                transitionProperty: "backgroundColor", transitionDuration: 200, transitionTimingFunction: EASE_OUT }]}>
                <LiveText text={distance} style={[styles.chipText, past && styles.chipTextPast]} />
              </Animated.View>
            )}
            {note && <Text style={styles.note}>{note}</Text>}
          </View>
        )}

        {mode === "edit" && (
          <Dim dim={dim}>
            <Text style={styles.why}>{t.why}</Text>
            <Press onPress={onLocate} disabled={locating} accessibilityRole="button" accessibilityLabel={`${t.useLocation}. ${t.useLocationSub}`}
              accessibilityState={{ busy: locating }} style={styles.locate}>
              <Crossfade active={locating ? "busy" : "icon"} style={styles.locateIcon} items={{
                icon: <LocateFixed size={22} color={color.purple} aria-hidden />,
                busy: <ActivityIndicator color={color.purple} />,
              }} />
              <View style={styles.grow}>
                <Text style={styles.locateTitle}>{t.useLocation}</Text>
                <Text style={styles.muted}>{t.useLocationSub}</Text>
              </View>
            </Press>
            <SolidButton label={t.confirm} onPress={onConfirm} busy={saving} disabled={!canConfirm} />
          </Dim>
        )}

        {mode === "saved" && (
          <Reveal ground={color.white}>
            <View style={styles.saved}>
              <View style={styles.okIcon}><BadgeCheck size={22} color={color.approved} aria-hidden /></View>
              <View style={styles.grow}>
                <Text style={styles.okTitle} accessibilityRole="header">{t.savedTitle}</Text>
                <Text style={styles.muted}>{t.savedBody}</Text>
              </View>
            </View>
            <SolidButton label={t.back} onPress={onBack} />
            <Press onPress={onMoveAgain} accessibilityRole="button" accessibilityLabel={t.moveAgain} style={styles.link}>
              <Text style={styles.linkText}>{t.moveAgain}</Text>
            </Press>
          </Reveal>
        )}
      </Pulse>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: { borderRadius: 28, padding: 16, overflow: "hidden" },
  alertWrap: { marginBottom: 12, borderRadius: 16 },
  alert: { flexDirection: "row", gap: 10, alignItems: "flex-start", padding: 12, borderRadius: 16, backgroundColor: color.problemBg },
  alertText: { flex: 1, fontSize: 14, lineHeight: 20, fontWeight: "500", color: color.problem },
  lab: { fontSize: 13, fontWeight: "700", color: color.cement },
  coords: { fontSize: 22, fontWeight: "800", letterSpacing: -0.4, color: color.ink, fontVariant: ["tabular-nums"], marginTop: 2 },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 6 },
  chip: { minHeight: 28, justifyContent: "center", paddingHorizontal: 10, borderRadius: 14 },
  chipText: { fontSize: 12.5, fontWeight: "700", color: color.purple, fontVariant: ["tabular-nums"] },
  chipTextPast: { color: color.problem },
  note: { fontSize: 13.5, color: color.cement },
  why: { fontSize: 13.5, lineHeight: 19, color: color.cement, marginTop: 10 },
  locate: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, marginVertical: 8, borderRadius: 16 },
  locateIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: color.pill },
  locateTitle: { fontSize: 15, fontWeight: "700", color: color.purple },
  grow: { flex: 1 },
  muted: { fontSize: 13, lineHeight: 18, color: color.cement },
  saved: { flexDirection: "row", gap: 12, alignItems: "center", paddingVertical: 14 },
  okIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: color.approvedBg, alignItems: "center", justifyContent: "center" },
  okTitle: { fontSize: 17, fontWeight: "700", color: color.ink },
  link: { minHeight: 48, alignItems: "center", justifyContent: "center", marginTop: 4 },
  linkText: { fontSize: 15, fontWeight: "700", color: color.purple },
});
