import { useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Download, ExternalLink, X, ZoomIn } from "lucide-react-native";
import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FormatTile } from "@/features/documents/components/format-tile";
import { downloadDocument, fileLink, loadVersion } from "@/features/documents/repositories/document-repository";
import { formatOf } from "@/features/documents/utils/document-rules";
import { FieldError } from "@/shared/components/field-error";
import { EASE_OUT, Press } from "@/shared/components/motion";
import { Bone, Skeleton } from "@/shared/components/skeleton";
import { SolidButton } from "@/shared/components/solid-button";
import { ZoomImage } from "@/shared/components/zoom-image";
import { useOnFocus } from "@/shared/hooks/use-on-focus";
import { backOr, projectHref } from "@/shared/utils/navigation";
import { dash, docs as t } from "@/strings";
import { color } from "@/theme";

// The viewer: the format decides the view (PRODUCT D41). A photo opens here to pinch and drag; a CAD drawing
// or a sheet gets a way to another app. PDFs open in the in-app browser, which pages them natively.
// A tap hides the controls so the paper has the whole screen (UI19 rule 6).
export default function Viewer() {
  const { id, doc } = useLocalSearchParams<{ id: string; doc: string }>();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { data, failed, retry } = useOnFocus(useCallback(async () => {
    const version = await loadVersion(doc);
    const format = formatOf(version.name);
    return { version, format, url: format.kind === "image" ? await fileLink(version) : null };
  }, [doc]));
  const [bare, setBare] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const download = () => data && downloadDocument(data.version).catch(() => setError(t.openFailed));
  const lift = bare && !reduced ? 12 : 0; // the controls slide off the near edge as they fade
  const name = data ? t.name(data.version.type) : "";

  return (
    <View style={styles.screen}>
      <StatusBar style="light" hidden={bare} />
      {!data && !failed && <Skeleton tone="purple" style={styles.center}><Bone w="88%" h="62%" r={12} /></Skeleton>}
      {failed && (
        <View style={[styles.center, styles.other]}>
          <Text style={styles.body} accessibilityRole="alert">{t.openFailed}</Text>
          <SolidButton label={dash.tryAgain} onPress={retry} />
        </View>
      )}
      {data?.url && <ZoomImage uri={data.url} label={name} onTap={() => setBare((b) => !b)} />}
      {data && data.format.kind !== "image" && (
        <View style={[styles.center, styles.other]}>
          <FormatTile format={data.format} large />
          <Text style={styles.title} accessibilityRole="header">{t.otherTitle}</Text>
          <Text style={styles.body}>{t.otherBody(data.format.label)}</Text>
          <View style={styles.actions}>
            <SolidButton label={t.openElsewhere} Icon={ExternalLink} onPress={download} />
            <Press onPress={download} accessibilityRole="button" style={styles.ghost}>
              <Download size={18} color={color.white} aria-hidden />
              <Text style={styles.ghostText}>{t.download}</Text>
            </Press>
          </View>
          <FieldError text={error} tone="dark" center />
        </View>
      )}

      <Animated.View pointerEvents={bare ? "none" : "box-none"} style={[styles.top, { paddingTop: insets.top + 8 }, {
        opacity: bare ? 0 : 1, transform: [{ translateY: -lift }],
        transitionProperty: ["opacity", "transform"], transitionDuration: 250, transitionTimingFunction: EASE_OUT,
      }]}>
        <Press onPress={() => backOr(projectHref(id))} accessibilityRole="button" accessibilityLabel={t.close} style={styles.round}>
          <X size={22} color={color.white} aria-hidden />
        </Press>
        <View style={styles.name}>
          <Text style={styles.nameText} numberOfLines={1}>{name}</Text>
          {data && <Text style={styles.meta}>{t.version(data.version.version)}, {data.format.label}</Text>}
        </View>
        <Press onPress={download} accessibilityRole="button" accessibilityLabel={t.download} style={styles.round}>
          <Download size={22} color={color.white} aria-hidden />
        </Press>
      </Animated.View>
      {data?.url && (
        <Animated.View pointerEvents="none" style={[styles.bottom, { paddingBottom: insets.bottom + 20 }, {
        opacity: bare ? 0 : 1, transform: [{ translateY: lift }],
        transitionProperty: ["opacity", "transform"], transitionDuration: 250, transitionTimingFunction: EASE_OUT,
      }]}>
          <View style={styles.pill}>
            <ZoomIn size={16} color={color.white} aria-hidden />
            <Text style={styles.pillText}>{t.zoomHint}</Text>
          </View>
          <FieldError text={error} tone="dark" center />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.ink },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  other: { paddingHorizontal: 32, gap: 12 },
  title: { fontSize: 20, fontWeight: "800", color: color.white, marginTop: 10, textAlign: "center" },
  body: { fontSize: 15, lineHeight: 22, color: color.onPurpleMuted, textAlign: "center" },
  actions: { alignSelf: "stretch", gap: 4, marginTop: 12 },
  ghost: { minHeight: 52, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center" },
  ghostText: { fontSize: 16, fontWeight: "700", color: color.white },
  top: { position: "absolute", left: 0, right: 0, top: 0, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12,
    paddingBottom: 12, backgroundColor: color.onPhoto },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: color.onPurpleOff },
  name: { flex: 1, minWidth: 0 },
  nameText: { fontSize: 15, fontWeight: "700", color: color.white },
  meta: { fontSize: 12, color: color.onPurpleMuted, marginTop: 1 },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0, alignItems: "center", gap: 8 },
  pill: { minHeight: 36, borderRadius: 18, paddingHorizontal: 14, flexDirection: "row", gap: 6, alignItems: "center", backgroundColor: color.onPhoto },
  pillText: { fontSize: 13, fontWeight: "700", color: color.white },
});
