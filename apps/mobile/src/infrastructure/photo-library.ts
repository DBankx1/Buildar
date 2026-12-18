import { File, Paths } from "expo-file-system";
import { Asset, requestPermissionsAsync } from "expo-media-library";

/** Downloads a file and saves it to the phone's photos. Resolves false when the person doesn't allow it. */
export async function saveToPhotos(url: string, fileName: string): Promise<boolean> {
  const { granted } = await requestPermissionsAsync(true); // add only: Buildar never reads the photo library
  if (!granted) return false;
  const file = await File.downloadFileAsync(url, new File(Paths.cache, fileName), { idempotent: true });
  try {
    await Asset.create(file.uri);
  } finally {
    file.delete(); // the library keeps its own copy
  }
  return true;
}
