import * as Location from "expo-location";
import type { Point } from "@/features/site/utils/site-geo";

export type Fix = Point & { accuracyM: number | null };

/** Where the phone is now, or null when the person doesn't allow location. Throws when the phone can't find itself. */
export async function currentFix(): Promise<Fix | null> {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) return null;
  const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
  return { lat: coords.latitude, lng: coords.longitude, accuracyM: coords.accuracy };
}
