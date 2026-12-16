import { StatusBar } from "expo-status-bar";
import type { ReactElement } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DashError, DashLoading } from "@/components/dash-states";
import { dash } from "@/strings";
import { color, screen } from "@/theme";

// A list tab under the floating bar (Updates, Team): title, then rows, with loading, error and empty states.
export function TabPage<T extends { id: string }>({ title, items, failed, failedText, emptyText, onRetry, renderItem }: {
  title: string;
  items: T[] | undefined;
  failed: boolean;
  failedText: string;
  emptyText: string;
  onRetry: () => void;
  renderItem: (item: T, index: number) => ReactElement;
}) {
  const insets = useSafeAreaInsets();
  if (!items) return failed ? <DashError message={failedText} retry={dash.tryAgain} onRetry={onRetry} /> : <DashLoading />;
  return (
    <View style={screen}>
      <StatusBar style="dark" />
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => renderItem(item, index)}
        contentContainerStyle={[styles.list, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 120 }]}
        ItemSeparatorComponent={Gap}
        ListHeaderComponent={<Text style={styles.title} accessibilityRole="header">{title}</Text>}
        ListEmptyComponent={<Text style={styles.empty}>{emptyText}</Text>}
      />
    </View>
  );
}

const Gap = () => <View style={styles.gap} />;

const styles = StyleSheet.create({
  list: { paddingHorizontal: 20 },
  title: { fontSize: 30, fontWeight: "800", color: color.ink, letterSpacing: -0.6, marginBottom: 20 },
  empty: { fontSize: 15, lineHeight: 22, color: color.cement },
  gap: { height: 10 },
});
