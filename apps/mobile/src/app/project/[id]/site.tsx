import * as Haptics from "expo-haptics";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ChevronLeft, Move } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { useDerivedValue, useSharedValue, withSpring } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DashError } from "@/shared/components/dash-states";
import { Dim, EASE_OUT, Press } from "@/shared/components/motion";
import { SiteSkeleton } from "@/features/projects/components/screen-skeletons";
import { SiteMap, SiteMapSkeleton } from "@/features/site/components/site-map";
import { Skeleton } from "@/shared/components/skeleton";
import { usePinMotion } from "@/features/site/components/site-pin";
import { SiteSheet } from "@/features/site/components/site-sheet";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { currentFix } from "@/infrastructure/location";
import { backOr, projectHref } from "@/shared/utils/navigation";
import { siteTiles } from "@/features/site/repositories/places-repository";
import { isTooFar, loadSite, pinSite, type Site } from "@/features/site/repositories/site-repository";
import {
  COLS, distanceM, formatPoint, LIMIT_M, limitDp, metresPerDp, ROWS, roundedM, toOffset, toPoint, type Offset, type Point,
} from "@/features/site/utils/site-geo";
import { dash, site as t } from "@/strings";
import { card, color } from "@/theme";

const ALERT_MS = 4000; // a warning stays this long after the pin lands, then the sheet shrinks back

// The exact site (DESIGN UI23, DATA_MODEL DM43). The contractor drags the map under the pin onto the plot,
// within 500 m of the owner's address, and confirms; the owner gets an update. Everyone else sees it read-only.
export default function SitePage() {
  const { id, view } = useLocalSearchParams<{ id: string; view?: string }>(); // view: opened from the ⋮ menu, to look only
  const { session } = useAuth();
  const insets = useSafeAreaInsets();
  const [site, setSite] = useState<Site>();
  const [failed, setFailed] = useState(false);
  const [fix, setFix] = useState<Point | null>(null); // the centre, for a project with no address point
  const [tiles, setTiles] = useState<string[]>();
  const [attempt, setAttempt] = useState(0); // a retry fetches the map again
  const [dragging, setDragging] = useState(false);
  const [hinted, setHinted] = useState(true);
  const [past, setPast] = useState(false);
  const [alert, setAlert] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [me, setMe] = useState<Offset | null>(null);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const alertTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const asked = useRef(0); // a location answer that lands after the person moved the pin is dropped
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const pin = usePinMotion();

  const load = useCallback(() => {
    let live = true;
    setFailed(false);
    loadSite(id, session?.user.id ?? "").then((s) => live && setSite(s), () => live && setFailed(true));
    return () => { live = false; };
  }, [id, session?.user.id]);
  useFocusEffect(load);

  const centre = site?.addressPoint ?? site?.pin ?? fix;
  const mpd = centre ? metresPerDp(centre.lat) : 1;
  const limit = site?.addressPoint ? limitDp(mpd) : null;
  const contractor = site?.role === "contractor" && !view;
  const canEdit = contractor && !saved;

  // The map is centred on the owner's address; an existing pin starts where it was put.
  useEffect(() => {
    if (!centre) return;
    let live = true;
    siteTiles(centre.lat, centre.lng).then((got) => {
      if (!live) return;
      if (got.length === COLS * ROWS) setTiles(got);
      else setFailed(true); // a grid of another shape would put the pin in the wrong place
    }, () => live && setFailed(true));
    if (site?.pin) {
      const o = toOffset(site.pin, centre, mpd);
      x.set(o.x);
      y.set(o.y);
    }
    return () => { live = false; };
  }, [centre?.lat, centre?.lng, attempt]); // eslint-disable-line react-hooks/exhaustive-deps -- once per centre, not per object

  useEffect(() => () => clearTimeout(alertTimer.current), []);

  const words = { on: t.onAddress, from: t.metresFrom, past: t.pastLimit(LIMIT_M) };
  const hasAddress = !!site?.addressPoint;
  const coords = useDerivedValue(() => (centre ? formatPoint(toPoint({ x: x.get(), y: y.get() }, centre, mpd)) : ""));
  const distance = useDerivedValue(() => {
    const m = Math.hypot(x.get(), y.get()) * mpd;
    if (m > LIMIT_M + 1) return words.past;
    return m < 5 ? words.on : `${roundedM(m)}${words.from}`;
  });

  const warn = useCallback((text: string, ms?: number) => {
    clearTimeout(alertTimer.current);
    setAlert(text);
    if (ms) alertTimer.current = setTimeout(() => setAlert(null), ms);
  }, []);

  const onLift = useCallback(() => {
    asked.current++;
    setDragging(true);
    setHinted(false);
    setNote(null);
    setMe(null);
  }, []);
  const onDrop = useCallback(() => {
    setDragging(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setAlert((now) => {
      if (now) alertTimer.current = setTimeout(() => setAlert(null), ALERT_MS);
      return now;
    });
  }, []);
  const onPast = useCallback((now: boolean) => {
    setPast(now);
    if (!now) return;
    warn(t.tooFar(LIMIT_M));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, [warn]);

  if (!site) return failed ? <DashError message={t.loadFailed} retry={dash.tryAgain} onRetry={load} /> : <SiteSkeleton />;
  if (failed) return <DashError message={t.loadFailed} retry={dash.tryAgain} onRetry={() => { setTiles(undefined); setAttempt((a) => a + 1); load(); }} />;

  async function locate() {
    const ask = ++asked.current;
    setLocating(true);
    setAlert(null);
    try {
      const at = await currentFix();
      if (ask !== asked.current) return;
      if (!at) return warn(t.noPermission);
      const accuracy = at.accuracyM === null ? null : t.fromFix(Math.round(at.accuracyM));
      if (site?.addressPoint && distanceM(site.addressPoint, at) > LIMIT_M) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return warn(t.fixTooFar(t.km(distanceM(site.addressPoint, at))));
      }
      if (!centre) { // no address point: the phone's position becomes the centre
        setFix(at);
        setNote(accuracy);
        return;
      }
      const o = toOffset(at, centre, mpd);
      pin.raise();
      x.set(withSpring(o.x, { duration: 500, dampingRatio: 1 }));
      y.set(withSpring(o.y, { duration: 500, dampingRatio: 1 }, (done) => { "worklet"; if (done) pin.land(); }));
      setMe(o);
      setHinted(false);
      setNote(accuracy);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {
      if (ask === asked.current) warn(t.noFix);
    } finally {
      setLocating(false);
    }
  }

  async function confirm() {
    if (!centre) return;
    setSaving(true);
    setAlert(null);
    try {
      await pinSite(id, toPoint({ x: x.get(), y: y.get() }, centre, mpd));
      setSaved(true);
      pin.ring();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      warn(isTooFar(e) ? t.tooFar(LIMIT_M) : t.saveFailed);
    } finally {
      setSaving(false);
    }
  }

  const showPin = contractor ? !!centre : !!site.pin;
  const ownerSees = site.role === "owner";
  const mode = !contractor ? "view" : saved ? "saved" : "edit";
  const viewNote = site.pin ? (site.markedBy ? t.markedBy(site.markedBy) : null) : t.notYet;

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      {centre && tiles ? (
        <SiteMap
          tiles={tiles}
          label={canEdit ? t.mapLabel(LIMIT_M) : t.mapView}
          x={x} y={y}
          limit={limit}
          locked={!canEdit}
          pin={pin}
          saved={saved}
          showPin={showPin}
          centreLabel={hasAddress ? { title: ownerSees ? t.yourAddress : t.ownerAddress, address: site.address } : null}
          me={me}
          onLift={onLift}
          onDrop={onDrop}
          onPast={onPast}
          onFailed={() => setFailed(true)}
        />
      ) : centre ? (
        <Skeleton style={StyleSheet.absoluteFill}><SiteMapSkeleton /></Skeleton>
      ) : (
        <View style={styles.start}><Text style={styles.startText}>{contractor ? t.startBody : t.notYet}</Text></View>
      )}

      <View style={[styles.top, { top: insets.top + 6 }]} pointerEvents="box-none">
        <Dim dim={dragging}>
          <View style={styles.topRow}>
            <Press onPress={() => backOr(projectHref(id))} accessibilityRole="button" accessibilityLabel={t.back} style={[card, styles.round]}>
              <ChevronLeft size={24} color={color.ink} aria-hidden />
            </Press>
            <View style={[card, styles.title]}>
              <Text style={styles.titleText} accessibilityRole="header">{canEdit ? t.title : t.titleView}</Text>
              <Text style={styles.titleSub} numberOfLines={1}>{site.name}</Text>
            </View>
          </View>
        </Dim>
        {canEdit && centre && (
          <Animated.View aria-hidden pointerEvents="none" style={[card, styles.hint, {
            opacity: hinted ? 1 : 0, transform: [{ scale: hinted ? 1 : 0.5 }], filter: [{ blur: hinted ? 0 : 4 }],
            transitionProperty: ["opacity", "transform", "filter"], transitionDuration: 200, transitionTimingFunction: EASE_OUT,
          }]}>
            <Move size={16} color={color.purple} aria-hidden />
            <Text style={styles.hintText}>{t.hint}</Text>
          </Animated.View>
        )}
      </View>

      <View style={[styles.bottom, { bottom: insets.bottom + 10 }]} pointerEvents="box-none">
        <SiteSheet
          mode={mode}
          coords={(contractor ? centre : site.pin) ? coords : null}
          distance={hasAddress && showPin ? distance : null}
          past={past}
          note={contractor ? note : viewNote}
          alert={alert}
          dim={dragging}
          locating={locating}
          saving={saving}
          canConfirm={!!centre}
          onLocate={locate}
          onConfirm={confirm}
          onBack={() => backOr(projectHref(id))}
          onMoveAgain={() => setSaved(false)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.mapGround },
  start: { flex: 1, justifyContent: "center", paddingHorizontal: 32, paddingBottom: 240 },
  startText: { fontSize: 16, lineHeight: 23, color: color.cement, textAlign: "center" },
  top: { position: "absolute", left: 12, right: 12, gap: 10 },
  topRow: { flexDirection: "row", gap: 8 },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  title: { flex: 1, minHeight: 48, borderRadius: 24, paddingHorizontal: 16, paddingVertical: 6, justifyContent: "center" },
  titleText: { fontSize: 16, fontWeight: "700", color: color.ink },
  titleSub: { fontSize: 12.5, color: color.cement },
  hint: { alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 8, minHeight: 40, paddingHorizontal: 14, borderRadius: 20 },
  hintText: { fontSize: 13.5, fontWeight: "600", color: color.purple },
  bottom: { position: "absolute", left: 10, right: 10 },
});
