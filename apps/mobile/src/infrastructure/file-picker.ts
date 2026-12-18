import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";

export type PickedFile = { uri: string; name: string; mimeType: string | undefined };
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
