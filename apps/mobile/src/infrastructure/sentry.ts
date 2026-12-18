import * as Sentry from "@sentry/react-native";
import { isRunningInExpoGo } from "expo";

// Crashes, handled errors, logs, traces and profiles. No DSN (local dev without one) means nothing is sent.
// Privacy: no phone numbers, names or IPs leave the app (sendDefaultPii off); people are known by their id only.
Sentry.init({
  dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
  environment: __DEV__ ? "development" : "production",
  sendDefaultPii: false,
  enableLogs: true,
  tracesSampleRate: __DEV__ ? 1 : 0.2, // shortcut: 20% of sessions traced, raise or lower once real traffic shows the cost
  profilesSampleRate: 1, // of the traced sessions
  enableNativeFramesTracking: !isRunningInExpoGo(),
  integrations: [
    Sentry.expoRouterIntegration({ enableTimeToInitialDisplay: !isRunningInExpoGo() }),
    Sentry.consoleLoggingIntegration({ levels: ["warn", "error"] }),
  ],
});

export { Sentry };
