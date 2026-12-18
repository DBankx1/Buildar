import { Sentry } from "@/infrastructure/sentry"; // first, so it sees everything after it
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AuthProvider, useAuth } from "@/features/auth/hooks/use-auth";

export default Sentry.wrap(RootLayout);
// A screen that crashes shows Expo Router's "try again" screen instead of a blank app; metro.config.js wraps it so it reports to Sentry.
export { ErrorBoundary } from "expo-router";

function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <Routes />
      </AuthProvider>
    </GestureHandlerRootView>
  );
}

function Routes() {
  const { session, name, welcomePending } = useAuth();
  if (session === undefined || (session && name === undefined)) return null; // splash stays up until we know

  const signedIn = !!session;
  const onboarding = signedIn && (!name || welcomePending);
  return (
    <Stack screenOptions={{ headerShown: false, animation: "fade" }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="verify" />
      </Stack.Protected>
      <Stack.Protected guard={onboarding}>
        <Stack.Screen name="your-name" />
        <Stack.Screen name="welcome" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && !onboarding}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="you/account" />
        <Stack.Screen name="you/privacy" />
        <Stack.Screen name="you/accessibility" />
        <Stack.Screen name="you/about" />
        <Stack.Screen name="project/[id]/index" />
        <Stack.Screen name="project/[id]/budget" options={{ animation: "default" }} />
        <Stack.Screen name="project/[id]/papers/[section]" options={{ animation: "default" }} />
        <Stack.Screen name="project/[id]/invite" options={{ animation: "default" }} />
        <Stack.Screen name="project/[id]/drawings" options={{ animation: "default" }} />
        <Stack.Screen name="project/[id]/document" options={{ animation: "default" }} />
        <Stack.Screen name="project/[id]/settings" options={{ animation: "default" }} />
        <Stack.Screen name="project/[id]/photos" options={{ animation: "default" }} />
        <Stack.Screen name="project/[id]/photo" options={{ presentation: "fullScreenModal", animation: "slide_from_bottom" }} />
        <Stack.Screen name="project/[id]/view" options={{ presentation: "fullScreenModal", animation: "fade" }} />
        <Stack.Screen name="project/[id]/site-photo" options={{ presentation: "fullScreenModal", animation: "fade" }} />
        <Stack.Screen
          name="project/[id]/add-document"
          options={{ presentation: "formSheet", sheetAllowedDetents: [0.88], sheetGrabberVisible: true, sheetCornerRadius: 30 }}
        />
        <Stack.Screen
          name="project/[id]/review"
          options={{ presentation: "formSheet", sheetAllowedDetents: [0.94], sheetGrabberVisible: true, sheetCornerRadius: 30 }}
        />
      </Stack.Protected>
      {/* Open to anyone signed in, so the name step can go straight here while the guards above switch. */}
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="new-project" />
      </Stack.Protected>
    </Stack>
  );
}
