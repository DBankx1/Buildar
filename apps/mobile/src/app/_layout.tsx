import { Stack } from "expo-router";
import { AuthProvider, useAuth } from "@/lib/auth";

export default function RootLayout() {
  return (
    <AuthProvider>
      <Routes />
    </AuthProvider>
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
        <Stack.Screen name="home" />
      </Stack.Protected>
    </Stack>
  );
}
