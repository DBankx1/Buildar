import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { Eye, Info, Lock, UserCheck } from "lucide-react-native";
import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { PaperSlot } from "@/features/documents/components/paper-slot";
import { listDocuments, MAX_BYTES, openDocument, uploadDocument, type Doc } from "@/features/documents/repositories/document-repository";
import { SubPageSkeleton } from "@/features/projects/components/screen-skeletons";
import { SECTIONS, sectionDone, type SectionKey } from "@/features/setup/utils/setup";
import { pickFile } from "@/infrastructure/file-picker";
import { Chip } from "@/shared/components/chip";
import { DashError } from "@/shared/components/dash-states";
import { Dim, Pulse } from "@/shared/components/motion";
import { SolidButton } from "@/shared/components/solid-button";
import { SubPage } from "@/shared/components/sub-page";
import { when } from "@/shared/utils/format";
import { backOr, projectHref } from "@/shared/utils/navigation";
import { dash, projectSetup as t } from "@/strings";
import { card, color } from "@/theme";

const SEEN_ICON = { owner: Lock, contractor: Eye, approves: UserCheck };

// Setup steps 2 to 5: one section of papers. The owner decides which papers fit their land; the app
// only asks that the needed ones are in (PRODUCT D40, D35: it stores them, it doesn't verify them).
export default function Papers() {
  const { id, section } = useLocalSearchParams<{ id: string; section: string }>();
  const key = section as SectionKey;
  const [docs, setDocs] = useState<Map<string, Doc>>();
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<string | null>(null); // the slot showing its two ways in
  const [uploading, setUploading] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string | null>>({});

  const load = useCallback(() => {
    let live = true;
    setFailed(false);
    listDocuments(id).then((d) => live && setDocs(d), () => live && setFailed(true));
    return () => { live = false; };
  }, [id]);
  useFocusEffect(load);

  if (!(key in SECTIONS)) return <DashError message={t.loadFailed} retry={t.backToSetup} onRetry={() => backOr(projectHref(id))} />;
  if (!docs) return failed ? <DashError message={t.loadFailed} retry={dash.tryAgain} onRetry={load} /> : <SubPageSkeleton />;

  const { seen, slots } = SECTIONS[key];
  const SeenIcon = SEEN_ICON[seen];
  const done = sectionDone(key, new Set(docs.keys()));
  const fail = (type: string, message: string | null) => setErrors((e) => ({ ...e, [type]: message }));

  async function pick(type: string, how: "camera" | "file") {
    setOpen(null);
    fail(type, null);
    const picked = await pickFile(how, type);
    if (picked === "denied") return fail(type, t.cameraDenied);
    if (!picked) return;
    const { file, size } = picked;
    if (size && size > MAX_BYTES) return fail(type, t.tooBig);

    setUploading((u) => ({ ...u, [type]: file.name }));
    try {
      const doc = await uploadDocument(id, type, file);
      setDocs((d) => new Map(d).set(type, doc));
    } catch {
      fail(type, t.uploadFailed);
    } finally {
      setUploading(({ [type]: _, ...rest }) => rest);
    }
  }

  const footer = <SolidButton label={done ? t.done : t.backToSetup} onPress={() => backOr(projectHref(id))} />;

  return (
    <SubPage title={t.step[key]} intro={t.rule[key]} footer={footer}>
      <Pulse when={done} style={styles.pulse}>
        <View style={[card, styles.seen]}>
          <Chip tone="neutral" icon={<SeenIcon size={14} color={color.cement} aria-hidden />}>{t.seenLong[seen]}</Chip>
        </View>
      </Pulse>
      {slots.map(({ type, need }) => {
        const doc = docs.get(type);
        return (
          <Dim key={type} dim={open !== null && open !== type}>
            <PaperSlot
              name={t.slot[type].name}
              hint={t.slot[type].hint}
              need={need}
              file={doc ? { name: doc.name, meta: t.fileMeta(doc.version, when(doc.addedAt)) } : null}
              uploading={uploading[type] ?? null}
              open={open === type}
              error={errors[type] ?? null}
              onOpen={() => setOpen(type)}
              onClose={() => setOpen(null)}
              onPick={(how) => pick(type, how)}
              onView={() => doc && openDocument(doc).catch(() => fail(type, t.openFailed))}
            />
          </Dim>
        );
      })}
      <View style={styles.note}>
        <Info size={15} color={color.cement} aria-hidden />
        <Text style={styles.noteText}>{t.notVerified}</Text>
      </View>
    </SubPage>
  );
}

const styles = StyleSheet.create({
  pulse: { borderRadius: 24 },
  seen: { padding: 14, flexDirection: "row" },
  note: { flexDirection: "row", gap: 8, alignItems: "flex-start", paddingHorizontal: 4 },
  noteText: { flex: 1, fontSize: 13, lineHeight: 19, color: color.cement },
});
