import { Download, Expand, Eye, RefreshCw, type LucideIcon } from "lucide-react-native";
import { Image } from "expo-image";
import type { ReactNode } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { FormatTile } from "@/features/documents/components/format-tile";
import type { Format } from "@/features/documents/utils/document-rules";
import { Crossfade, Press, Reveal } from "@/shared/components/motion";
import { signedImage } from "@/shared/utils/signed-image";
import { docs as t } from "@/strings";
import { card, color } from "@/theme";

// The top of a document's page: the paper itself as a large card (tap to open full screen), its tags, and three tools.
// `previewUrl` is a photo or a PDF to draw in the card; until it arrives, or when the phone can't draw it, the format tile shows.
export function DocTop({ format, previewUrl, tags, canReplace, replacing, onView, onDownload, onReplace }: {
  format: Format; previewUrl: string | null; tags: ReactNode; canReplace: boolean; replacing: boolean;
  onView: () => void; onDownload: () => void; onReplace: () => void;
}) {
  const kind = format.kind === "other" ? t.kind.other(format.label) : t.kind[format.kind];
  return (
    <View style={styles.top}>
      <Press onPress={onView} accessibilityRole="button" accessibilityLabel={`${t.view}. ${kind}`} style={[card, styles.preview]}>
        <FormatTile format={format} large />
        {previewUrl && (
          // The paper wipes in over its tile (UI19 rule 5); it ignores touches, so a tap opens it full screen.
          <Reveal key={previewUrl} ground={color.pill} style={StyleSheet.absoluteFill}>
            <View pointerEvents="none" style={styles.fill} aria-hidden>
              {format.kind === "image"
                ? <Image source={signedImage(previewUrl)} contentFit="cover" style={styles.fill} alt="" />
                : <WebView source={{ uri: previewUrl }} style={styles.fill} scrollEnabled={false} />}
            </View>
          </Reveal>
        )}
        <View style={styles.open}>
          <Expand size={14} color={color.white} aria-hidden />
          <Text style={styles.openText}>{kind}, {t.tapToOpen.toLowerCase()}</Text>
        </View>
      </Press>
      <View style={styles.tags}>{tags}</View>
      <View style={styles.tools}>
        <Tool Icon={Eye} label={t.view} onPress={onView} />
        <Tool Icon={Download} label={t.download} onPress={onDownload} />
        <Tool Icon={RefreshCw} label={t.replace} onPress={onReplace} disabled={!canReplace} busy={replacing} />
      </View>
    </View>
  );
}

function Tool({ Icon, label, onPress, disabled = false, busy = false }: {
  Icon: LucideIcon; label: string; onPress: () => void; disabled?: boolean; busy?: boolean;
}) {
  const ink = disabled ? color.cement : color.purple;
  return (
    <View style={styles.grow}>
      <Press onPress={onPress} disabled={disabled || busy} accessibilityRole="button" accessibilityLabel={label}
        accessibilityState={{ disabled, busy }} style={[card, styles.tool, disabled && styles.off]}>
        <Crossfade active={busy ? "busy" : "icon"} style={styles.icon} items={{
          icon: <Icon size={22} color={ink} aria-hidden />,
          busy: <ActivityIndicator size="small" color={color.purple} />,
        }} />
        <Text style={[styles.toolText, { color: ink }]}>{label}</Text>
      </Press>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { gap: 14 },
  preview: { minHeight: 240, borderRadius: 24, overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: color.pill },
  fill: { flex: 1 },
  open: { position: "absolute", left: 12, bottom: 12, minHeight: 32, borderRadius: 16, paddingHorizontal: 12, flexDirection: "row",
    alignItems: "center", gap: 6, backgroundColor: color.onPhoto },
  openText: { fontSize: 13, fontWeight: "700", color: color.white },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tools: { flexDirection: "row", gap: 8 },
  grow: { flex: 1 },
  tool: { minHeight: 76, borderRadius: 18, alignItems: "center", justifyContent: "center", gap: 6 },
  off: { opacity: 0.5 },
  icon: { width: 24, height: 24 },
  toolText: { fontSize: 13, fontWeight: "700" },
});
