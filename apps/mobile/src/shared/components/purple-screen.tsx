import { StatusBar } from "expo-status-bar";
import type { ReactNode } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { color } from "@/theme";

// The purple ground shared by sign-in, setup and welcome: safe area, light status bar,
// keyboard-aware scrolling that stretches at the ends (UI19 rule 4), and one centred column.
export function PurpleScreen({ children, contentStyle, columnStyle }: {
  children: ReactNode; contentStyle?: StyleProp<ViewStyle>; columnStyle?: StyleProp<ViewStyle>;
}) {
  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="light" />
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <ScrollView contentContainerStyle={[styles.content, contentStyle]} keyboardShouldPersistTaps="handled" overScrollMode="always">
          <View style={[styles.column, columnStyle]}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}


const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.purple },
  flex: { flex: 1 },
  content: { flexGrow: 1 },
  column: { width: "100%", alignSelf: "center" },
});
