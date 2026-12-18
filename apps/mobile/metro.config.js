// expo-sqlite (session storage) needs its .wasm file and cross-origin isolation to run in a browser.
// Sentry's config adds debug ids for source maps and wraps every route's error screen so it reports the error.
const { getSentryExpoConfig } = require("@sentry/react-native/metro");

const config = getSentryExpoConfig(__dirname, { autoWrapExpoRouterErrorBoundary: true });
config.resolver.assetExts.push("wasm");
config.server.enhanceMiddleware = (middleware) => (req, res, next) => {
  res.setHeader("Cross-Origin-Embedder-Policy", "credentialless");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  middleware(req, res, next);
};
module.exports = config;
