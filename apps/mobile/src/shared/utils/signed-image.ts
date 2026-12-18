// Signed storage links carry a new token on each load, and expo-image caches by link, so every visit would
// download the same photo again. The path without the token is stable, and stored files never change (evidence
// is append-only, documents get a new path per version), so it is a safe cache key.

/** An expo-image source for a signed storage link (or a local file), cached by its path. */
export function signedImage(url: string) {
  return { uri: url, cacheKey: url.split("?")[0] };
}
