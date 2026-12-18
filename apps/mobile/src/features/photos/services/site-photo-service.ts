import { router } from "expo-router";
import { pickFile } from "@/infrastructure/file-picker";

/** Opens the camera, then the photo check screen. Resolves false when the camera isn't allowed. */
export async function takeSitePhoto(projectId: string) {
  const shot = await pickFile("camera", "site-photo");
  if (shot === "denied") return false;
  if (shot) router.push({ pathname: "/project/[id]/photo", params: { id: projectId, uri: shot.file.uri } });
  return true;
}
