import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "@/lib/supabase";

export default function Home() {
  const [phone, setPhone] = useState<string>();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setPhone(data.user?.phone));
  }, []);

  return (
    <SafeAreaView style={styles.screen}>
      <Text style={styles.text}>Signed in as +{phone}</Text>
      <Pressable onPress={() => supabase.auth.signOut()} accessibilityRole="button" style={styles.button}>
        <Text style={styles.buttonText}>Sign out</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 24, justifyContent: "center", gap: 16, backgroundColor: "#fff" },
  text: { fontSize: 18 },
  button: { borderWidth: 1, borderColor: "#bbb", borderRadius: 8, padding: 14, alignItems: "center" },
  buttonText: { fontSize: 16 },
});
