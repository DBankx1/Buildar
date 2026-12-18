import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

const DISPLAY_WIDTH = 1080; // sharp in a full-width card on a 3x screen, and about 25 times smaller than the camera's file
const DISPLAY_QUALITY = 0.7;

/** A small WebP copy of a photo, for lists and cards. Runs natively, off the JS thread; the original is untouched. */
export async function displayCopy(uri: string): Promise<string> {
  const context = ImageManipulator.manipulate(uri);
  const full = await context.renderAsync();
  const image = full.width > DISPLAY_WIDTH ? await context.resize({ width: DISPLAY_WIDTH }).renderAsync() : full;
  const saved = await image.saveAsync({ format: SaveFormat.WEBP, compress: DISPLAY_QUALITY });
  return saved.uri;
}
