import { router, useLocalSearchParams } from "expo-router";
import { Info } from "lucide-react-native";
import { useCallback, useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { loadDocuments, MAX_BYTES, uploadDocument } from "@/features/documents/repositories/document-repository";
import { canReplace, sectionOf } from "@/features/documents/utils/document-rules";
import { SECTIONS, type SectionKey } from "@/features/setup/utils/setup";
import { pickFile } from "@/infrastructure/file-picker";
import { ChoiceChips, ChoiceChipsSkeleton } from "@/shared/components/choice-chips";
import { FieldError } from "@/shared/components/field-error";
import { FileRow } from "@/shared/components/file-row";
import { Pulse } from "@/shared/components/motion";
import { PickTiles } from "@/shared/components/pick-tiles";
import { useOnFocus } from "@/shared/hooks/use-on-focus";
import { docs as t, projectSetup } from "@/strings";
import { color, screen } from "@/theme";

// Add a paper (a native form sheet): name it, or pick one of the papers setup suggests, then take a photo
// or choose a file. The line under the name says who will see it before anything is sent (PRODUCT D41).
export default function AddDocument() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const insets = useSafeAreaInsets();
  const { data } = useOnFocus(useCallback(() => loadDocuments(id, session?.user.id ?? ""), [id, session?.user.id]));
  const [name, setName] = useState("");
  const [picked, setPicked] = useState<string | null>(null); // a suggested type
  const [uploading, setUploading] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const role = data?.role ?? "viewer";
  const existing = new Set([...(data?.papers ?? []), ...(data?.locked ?? [])].map((p) => p.type));
  const suggestions = (Object.keys(SECTIONS) as SectionKey[])
    .filter((k) => canReplace(k, role))
    .flatMap((k) => SECTIONS[k].slots.map((s) => s.type))
    .filter((type) => !existing.has(type))
    .map((type) => ({ key: type, label: t.name(type) }));
  // A typed name that matches a known paper files it in that paper's section.
  const typed = name.trim();
  const type = picked ?? Object.keys(projectSetup.slot).find((k) => t.name(k).toLowerCase() === typed.toLowerCase()) ?? typed;
  const section = sectionOf(type);
  const who = section === "ownership" || section === "survey" ? t.whoWill.private
    : section === "drawings" ? t.whoWill.drawings
    : role === "owner" ? t.whoWill.owner : t.whoWill.contractor(data?.owner ?? "");

  async function add(how: "camera" | "file") {
    setError(null);
    if (!type) return setError(t.nameNeeded);
    if (existing.has(type)) return setError(t.nameTaken(t.name(type)));
    if (!canReplace(section, role)) return setError(t.failed);
    const file = await pickFile(how, type, true);
    if (file === "denied") return setError(projectSetup.cameraDenied);
    if (!file) return;
    if (file.size && file.size > MAX_BYTES) return setError(projectSetup.tooBig);
    setUploading(file.file.name);
    try {
      await uploadDocument(id, type, file.file);
      setAdded(true);
      setTimeout(() => (router.canGoBack() ? router.back() : router.replace({ pathname: "/project/[id]", params: { id, tab: "documents" } })), 700); // let the pulse land before the sheet goes (UI19 rule 1)
    } catch {
      setError(projectSetup.uploadFailed);
      setUploading(null);
    }
  }

  return (
    <ScrollView style={screen} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
      <Text style={styles.title} accessibilityRole="header">{t.addTitle}</Text>
      <Text style={styles.lede}>{role === "owner" ? t.addLedeOwner : t.addLede(data?.owner ?? "")}</Text>

      <Text style={styles.label} nativeID="doc-name">{t.nameLabel}</Text>
      <TextInput value={picked ? t.name(picked) : name} onChangeText={(v) => { setName(v); setPicked(null); setError(null); }}
        placeholder={t.namePlaceholder} placeholderTextColor={color.cement} accessibilityLabelledBy="doc-name" accessibilityLabel={t.nameLabel}
        maxLength={80} autoCapitalize="sentences" editable={!uploading} style={styles.input} />
      {typed || picked ? (
        <View style={styles.who}>
          <Info size={15} color={color.cement} aria-hidden />
          <Text style={styles.whoText}>{who}</Text>
        </View>
      ) : null}

      {!data && (
        <>
          <Text style={styles.label}>{t.suggestions}</Text>
          <ChoiceChipsSkeleton />
        </>
      )}
      {suggestions.length > 0 && !uploading && (
        <>
          <Text style={styles.label}>{t.suggestions}</Text>
          <ChoiceChips label={t.suggestions} options={suggestions} value={picked} onChange={(k) => { setPicked(k); setError(null); }} />
        </>
      )}

      <View style={styles.picks}>
        {uploading
          ? <Pulse when={added} style={styles.pulse}><FileRow name={uploading} meta={added ? t.addedDone : projectSetup.uploading} uploading={!added} label={projectSetup.uploading} /></Pulse>
          : <PickTiles onPick={add} fileHint={t.chooseAny} />}
      </View>
      <FieldError text={error} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 28 },
  title: { fontSize: 24, fontWeight: "800", color: color.ink, letterSpacing: -0.3 },
  lede: { fontSize: 15, lineHeight: 22, color: color.cement, marginTop: 6 },
  label: { fontSize: 13, fontWeight: "700", color: color.cement, marginTop: 22, marginBottom: 8 },
  input: { minHeight: 56, borderRadius: 14, borderWidth: 1.5, borderColor: color.joint, backgroundColor: color.white, paddingHorizontal: 14,
    fontSize: 16, color: color.ink },
  who: { flexDirection: "row", gap: 8, alignItems: "flex-start", marginTop: 10 },
  whoText: { flex: 1, fontSize: 13, lineHeight: 19, color: color.cement },
  picks: { marginTop: 24 },
  pulse: { borderRadius: 14 },
});
