import assert from "node:assert/strict";
import { signedImage } from "./signed-image.ts";

const at = (token: string) => `https://x.supabase.co/storage/v1/object/sign/evidence/p/1/photo.jpg?token=${token}`;
assert.equal(signedImage(at("a")).cacheKey, signedImage(at("b")).cacheKey, "a new token is the same photo");
assert.equal(signedImage(at("a")).uri, at("a"), "still loads from the signed link");
assert.equal(signedImage("file:///tmp/shot.jpg").cacheKey, "file:///tmp/shot.jpg", "a local file keys by itself");

console.log("signed-image ok");
