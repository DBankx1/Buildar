import { useEffect, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { LinearTransition } from "react-native-reanimated";
import { mapImage, newSession, place, suggest, type Place, type Suggestion } from "@/features/site/repositories/places-repository";
import { ErrorLine, Field, Note } from "@/shared/components/form-controls";
import { Crossfade, EASE_OUT_FN } from "@/shared/components/motion";
import { Bone, Skeleton, TextBone } from "@/shared/components/skeleton";
import { setup as t } from "@/strings";
import { color, radius, type } from "@/theme";

const MIN_QUERY = 3;
const DEBOUNCE_MS = 300;

// Type, pick a Google suggestion, see where it lands (DM35). One white box grows to hold the
// suggestions, then the map, so the eye never loses it (UI19 rule 2). `onSearching` lets the
// screen dim everything else while the list is open (rule 6).
export function SiteSearch({ picked, onPick, onSearching }: {
  picked: Place | null; onPick: (p: Place | null) => void; onSearching: (open: boolean) => void;
}) {
  const [query, setQuery] = useState(picked?.address ?? "");
  const [results, setResults] = useState<Suggestion[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [looking, setLooking] = useState(false);
  const session = useRef(newSession()); // one per search, so Google bills typing and lookup together
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef(""); // answers to older queries are dropped

  useEffect(() => onSearching(!!results), [results, onSearching]);
  useEffect(() => () => clearTimeout(timer.current), []);

  function search(text: string) {
    setQuery(text);
    setFailed(false);
    if (picked) onPick(null);
    clearTimeout(timer.current);
    const input = text.trim();
    latest.current = input;
    if (input.length < MIN_QUERY) return setResults(null);
    timer.current = setTimeout(() => {
      suggest(input, session.current).then(
        (found) => { if (latest.current === input) setResults(found); },
        () => { if (latest.current === input) { setResults(null); setFailed(true); } },
      );
    }, DEBOUNCE_MS);
  }

  async function choose(s: Suggestion) {
    setLooking(true);
    try {
      const p = await place(s.id, session.current);
      session.current = newSession(); // the lookup ends this search session
      setQuery(p.address);
      setResults(null);
      onPick(p);
    } catch {
      setFailed(true);
    } finally {
      setLooking(false);
    }
  }

  return (
    <View style={styles.stack}>
      <Animated.View layout={LinearTransition.duration(240).easing(EASE_OUT_FN)} style={styles.box}>
        <Field value={query} onChangeText={search} placeholder={t.sitePlaceholder} accessibilityLabel={t.siteLabel}
          accessibilityHint={t.siteBody} autoCapitalize="words" autoCorrect={false} autoFocus={!picked} />
        {/* Results already shown stay while newer ones load, so the list does not flicker as you type. */}
        {looking && !results && <SuggestionsSkeleton />}
        {results && <Suggestions results={results} onChoose={choose} />}
        {picked && <SiteMap site={picked} />}
      </Animated.View>
      <ErrorLine text={failed ? t.siteFailed : null} />
      {picked && <Note text={t.siteNote} />}
    </View>
  );
}

// At most five rows from Google, so a plain map is fine here (no virtualised list needed).
function Suggestions({ results, onChoose }: { results: Suggestion[]; onChoose: (s: Suggestion) => void }) {
  return (
    <View style={styles.results} accessibilityLiveRegion="polite">
      {results.length === 0 && <Text style={styles.none}>{t.siteNone}</Text>}
      {results.map((s) => (
        <Pressable key={s.id} onPress={() => onChoose(s)} accessibilityRole="button" accessibilityLabel={`${s.main}, ${s.secondary}`}
          android_ripple={{ color: color.joint }} style={({ pressed }) => [styles.result, pressed && styles.resultPressed]}>
          <Text style={styles.resultMain}>{s.main}</Text>
          {!!s.secondary && <Text style={styles.resultSub}>{s.secondary}</Text>}
        </Pressable>
      ))}
      <Text style={styles.google}>{t.siteGoogle}</Text>
    </View>
  );
}

function SuggestionsSkeleton() {
  return (
    <Skeleton style={styles.results}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={styles.result}>
          <TextBone size={15} w="55%" />
          <TextBone size={13} w="80%" />
        </View>
      ))}
    </Skeleton>
  );
}

// Google's point for the picked address; the skeleton crossfades into the map (UI19 rule 3).
function SiteMap({ site }: { site: Place }) {
  const [image, setImage] = useState<{ for: Place; uri: string | null }>();
  useEffect(() => {
    let live = true; // a newer pick wins over a slow older image
    mapImage(site.lat, site.lng).then((uri) => live && setImage({ for: site, uri }), () => live && setImage({ for: site, uri: null }));
    return () => { live = false; };
  }, [site]);
  const uri = image?.for === site ? image.uri : null;

  return (
    <Crossfade active={uri ? "map" : "wait"} from={0.96} style={styles.map} items={{
      wait: <Skeleton style={StyleSheet.absoluteFill}><Bone h="100%" r={0} /></Skeleton>,
      // `alt` for Android and iOS; react-native-web reads only accessibilityLabel.
      map: uri && <Image source={{ uri }} alt={t.siteMapLabel(site.address)} accessible accessibilityRole="image"
        accessibilityLabel={t.siteMapLabel(site.address)} style={StyleSheet.absoluteFill} resizeMode="cover" />,
    }} />
  );
}

const styles = StyleSheet.create({
  stack: { gap: 12 },
  box: { backgroundColor: color.white, borderRadius: radius, overflow: "hidden" },
  results: { borderTopWidth: 1, borderTopColor: color.line },
  result: { minHeight: 56, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: color.line, justifyContent: "center" },
  resultPressed: { backgroundColor: color.concrete },
  resultMain: { fontSize: 15, fontWeight: "600", color: color.ink },
  resultSub: { fontSize: type.label, color: color.cement, marginTop: 2 },
  none: { fontSize: 14, color: color.cement, padding: 16 },
  google: { fontSize: 11, color: color.cement, textAlign: "right", paddingHorizontal: 12, paddingVertical: 6 },
  map: { height: 170, overflow: "hidden", backgroundColor: color.concrete },
});
