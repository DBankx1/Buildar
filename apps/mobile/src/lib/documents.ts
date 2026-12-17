import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import * as WebBrowser from "expo-web-browser";
import { Linking } from "react-native";
import { sectionOf, type Decision, type Section } from "@/lib/document-rules";
import { supabase } from "@/lib/supabase";

// Project documents (DM19, DM32, DM36, DM37). Each function throws the Supabase error; show it in plain words.

export type Doc = { id: string; type: string; version: number; name: string; path: string; addedAt: string };
export type PickedFile = { uri: string; name: string; mimeType: string | undefined };

export const MAX_BYTES = 50 * 1024 * 1024; // the documents bucket's limit

type Row = { id: string; type: string; version: number; file_path: string; created_at: string };
const fileName = (path: string) => path.slice(path.lastIndexOf("/") + 1);
const toDoc = (r: Row): Doc =>
  ({ id: r.id, type: r.type, version: r.version, path: r.file_path, name: fileName(r.file_path), addedAt: r.created_at });
const COLUMNS = "id, type, version, file_path, created_at";

/** The newest version of each document type this person can see (RLS hides the papers they may not see). */
export async function listDocuments(projectId: string): Promise<Map<string, Doc>> {
  const { data, error } = await supabase.from("document").select(COLUMNS).eq("project_id", projectId)
    .order("version", { ascending: false });
  if (error) throw error;
  const newest = new Map<string, Doc>();
  for (const row of data) if (!newest.has(row.type)) newest.set(row.type, toDoc(row));
  return newest;
}

// ---------- the Documents tab ----------

export type Version = Doc & { by: string; byMe: boolean };
export type Review = { version: number; decision: Decision; by: string; at: string; note: string | null };
export type Paper = { type: string; section: Section; versions: Version[]; reviews: Review[] }; // newest first
export type LockedPaper = { type: string; section: Section; asked: boolean; declined: boolean };
export type Member = { id: string; name: string; role: string; seesAllPapers: boolean };
export type AccessRequest = { type: string; userId: string; name: string; role: string; at: string };
export type Answer = { type: string; granted: boolean; at: string };
export type View = { name: string; times: number; last: string };
export type DocumentsData = {
  role: string;
  owner: string; // the owner's name
  papers: Paper[];
  locked: LockedPaper[]; // papers that exist but this person can't open
  team: Member[]; // everyone but the owner
  access: Record<string, Record<string, boolean>>; // type -> person -> the owner's choice
  views: Record<string, View[]>; // document id -> who opened it (the owner's audit trail)
  requests: AccessRequest[]; // open requests, for the owner
  answers: Answer[]; // the owner's answers to my requests in the last three days, newest first
};

/** Everything the Documents tab shows, for whoever is signed in. */
export async function loadDocuments(projectId: string, me: string): Promise<DocumentsData> {
  const [docs, reviews, members] = await Promise.all([
    supabase.from("document").select("id, type, version, file_path, created_at, uploaded_by, profile(name)")
      .eq("project_id", projectId).order("version", { ascending: false }),
    supabase.from("document_review").select("document_id, decision, note, created_at, profile(name)")
      .eq("project_id", projectId).order("created_at", { ascending: false }),
    supabase.from("membership").select("user_id, role, can_see_documents, profile(name)")
      .eq("project_id", projectId).is("ended_at", null),
  ]);
  if (docs.error) throw docs.error;
  if (reviews.error) throw reviews.error;
  if (members.error) throw members.error;

  const role = members.data.find((m) => m.user_id === me)?.role ?? "viewer";
  const versionOf = new Map(docs.data.map((d) => [d.id, d.version]));
  const papers = new Map<string, Paper>();
  for (const d of docs.data) {
    const paper = papers.get(d.type) ?? { type: d.type, section: sectionOf(d.type), versions: [], reviews: [] };
    paper.versions.push({ ...toDoc(d), by: d.profile?.name ?? "", byMe: d.uploaded_by === me });
    papers.set(d.type, paper);
  }
  for (const r of reviews.data) {
    const doc = docs.data.find((d) => d.id === r.document_id);
    if (!doc) continue;
    papers.get(doc.type)?.reviews.push({ version: versionOf.get(r.document_id) ?? 0, decision: r.decision as Decision,
      by: r.profile?.name ?? "", at: r.created_at, note: r.note });
  }

  const team = members.data.filter((m) => m.role !== "owner")
    .map((m) => ({ id: m.user_id, name: m.profile?.name ?? "", role: m.role, seesAllPapers: m.can_see_documents }));
  const owner = members.data.find((m) => m.role === "owner")?.profile?.name ?? "";
  const data: DocumentsData = { role, owner, papers: [...papers.values()], locked: [], team, access: {}, views: {}, requests: [], answers: [] };
  const named = (id: string) => members.data.find((m) => m.user_id === id);

  if (role === "owner") {
    const [access, requests, views] = await Promise.all([
      supabase.from("document_access").select("type, user_id, allowed").eq("project_id", projectId),
      supabase.from("document_request").select("type, user_id, created_at").eq("project_id", projectId).eq("state", "asked")
        .order("created_at", { ascending: false }),
      docs.data.length
        ? supabase.from("document_view").select("document_id, viewer_id, viewed_at, profile(name)")
          .in("document_id", docs.data.map((d) => d.id)).neq("viewer_id", me).order("viewed_at", { ascending: false })
        : { data: [], error: null },
    ]);
    if (access.error) throw access.error;
    if (requests.error) throw requests.error;
    if (views.error) throw views.error;
    for (const a of access.data) (data.access[a.type] ??= {})[a.user_id] = a.allowed;
    data.requests = requests.data.map((r) => ({ type: r.type, userId: r.user_id, name: named(r.user_id)?.profile?.name ?? "",
      role: named(r.user_id)?.role ?? "", at: r.created_at }));
    for (const v of views.data) {
      const list = (data.views[v.document_id] ??= []);
      const seen = list.find((x) => x.name === (v.profile?.name ?? ""));
      if (seen) seen.times++;
      else list.push({ name: v.profile?.name ?? "", times: 1, last: v.viewed_at });
    }
    return data;
  }

  const [types, mine] = await Promise.all([
    supabase.rpc("document_types", { p_project: projectId }),
    supabase.from("document_request").select("type, state, created_at, decided_at").eq("project_id", projectId).eq("user_id", me)
      .order("created_at", { ascending: false }),
  ]);
  if (types.error) throw types.error;
  if (mine.error) throw mine.error;
  data.locked = types.data.filter((t) => !t.can_see).map((t) => {
    const last = mine.data.find((r) => r.type === t.type);
    return { type: t.type, section: sectionOf(t.type), asked: last?.state === "asked", declined: last?.state === "declined" };
  });
  const since = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
  data.answers = mine.data.filter((r) => r.state !== "asked" && r.decided_at && r.decided_at > since)
    .map((r) => ({ type: r.type, granted: r.state === "granted", at: r.decided_at ?? r.created_at }))
    .sort((a, b) => b.at.localeCompare(a.at));
  return data;
}

/** One version of a paper, for the viewer. */
export async function loadVersion(documentId: string): Promise<Doc> {
  const { data, error } = await supabase.from("document").select(COLUMNS).eq("id", documentId).single();
  if (error) throw error;
  return toDoc(data);
}

/** Asks the owner to see a paper. Asking twice is harmless. */
export async function askDocument(projectId: string, type: string) {
  const { error } = await supabase.rpc("ask_document", { p_project: projectId, p_type: type });
  if (error) throw error;
}

/** The owner lets one person see one paper, or not; this answers their request too. */
export async function shareDocument(projectId: string, type: string, userId: string, allowed: boolean) {
  const { error } = await supabase.rpc("share_document", { p_project: projectId, p_type: type, p_user: userId, p_allowed: allowed });
  if (error) throw error;
}

/** The contractor's decision on the newest version of a drawing. "changes" needs a note. */
export async function reviewDocument(documentId: string, decision: Decision, note: string | null) {
  const { error } = await supabase.rpc("review_document", { p_document: documentId, p_decision: decision, p_note: note ?? "" });
  if (error) throw error;
}

// ---------- files ----------

// shortcut: Math.random ids; the primary key rejects the (vanishingly rare) clash. Use expo-crypto if ids ever need to be unguessable.
const newId = () => "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
  const r = (Math.random() * 16) | 0;
  return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
});

/** Uploads a file as the next version of `type`. The path carries the document's id, so the id is made here. */
export async function uploadDocument(projectId: string, type: string, file: PickedFile): Promise<Doc> {
  const id = newId();
  const safeName = file.name.replace(/[^\w.-]+/g, "-").slice(-80) || "file";
  const path = `${projectId}/${id}/${safeName}`;
  const body = await (await fetch(file.uri)).arrayBuffer();
  const upload = await supabase.storage.from("documents").upload(path, body, { contentType: file.mimeType, upsert: false });
  if (upload.error) throw upload.error;
  // shortcut: if this insert fails the file stays in storage with no row, so nobody can read it; sweep orphans if storage costs matter.
  const { data, error } = await supabase.from("document").insert({ id, project_id: projectId, type, file_path: path })
    .select(COLUMNS).single();
  if (error) throw error;
  return toDoc(data);
}

export type Picked = { file: PickedFile; size: number | undefined } | "denied" | null; // null: the person cancelled

/** A photo from the camera, or a file from the phone. `anyFile` allows CAD drawings and spreadsheets too. */
export async function pickFile(how: "camera" | "file", fallbackName: string, anyFile = false): Promise<Picked> {
  if (how === "camera") {
    const allowed = await ImagePicker.requestCameraPermissionsAsync();
    if (!allowed.granted) return "denied";
    const shot = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    if (shot.canceled) return null;
    const a = shot.assets[0];
    return { file: { uri: a.uri, name: a.fileName ?? `${fallbackName}.jpg`, mimeType: a.mimeType ?? "image/jpeg" }, size: a.fileSize };
  }
  const chosen = await DocumentPicker.getDocumentAsync({ type: anyFile ? "*/*" : ["application/pdf", "image/*"], copyToCacheDirectory: true });
  if (chosen.canceled) return null;
  const a = chosen.assets[0];
  return { file: { uri: a.uri, name: a.name, mimeType: a.mimeType }, size: a.size };
}

/** Logs the view (the owner's audit trail), then gives a 5-minute link to the file. */
export async function fileLink(doc: Pick<Doc, "id" | "path">, download = false) {
  const logged = await supabase.rpc("log_document_view", { p_document: doc.id });
  if (logged.error) throw logged.error;
  const { data, error } = await supabase.storage.from("documents").createSignedUrl(doc.path, 5 * 60, download ? { download: true } : undefined);
  if (error) throw error;
  return data.signedUrl;
}

/** Opens a PDF in the in-app browser, which shows it page by page. */
export async function openDocument(doc: Pick<Doc, "id" | "path">) {
  await WebBrowser.openBrowserAsync(await fileLink(doc));
}

/** Hands the file to the phone: it saves it, or offers the apps that open it (CAD viewers, spreadsheets). */
export async function downloadDocument(doc: Pick<Doc, "id" | "path">) {
  await Linking.openURL(await fileLink(doc, true));
}
