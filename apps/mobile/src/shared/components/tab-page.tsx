import { StatusBar } from "expo-status-bar";
import { Fragment, type ReactElement } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DashError } from "@/shared/components/dash-states";
import { Skeleton } from "@/shared/components/skeleton";
import { dash } from "@/strings";
import { color, screen } from "@/theme";

// A list tab under the floating bar (Updates, Team): title, then rows, with loading, error and empty states.
// While loading, the title is real and `placeholder` (a row skeleton) fills the list.
export function TabPage<T extends { id: string }>({ title, items, failed, failedText, emptyText, onRetry, renderItem, placeholder }: {
  title: string;
  items: T[] | undefined;
  failed: boolean;
  failedText: string;
  emptyText: string;
  onRetry: () => void;
  renderItem: (item: T, index: number) => ReactElement;
  placeholder: ReactElement;
}) {
  const insets = useSafeAreaInsets();
  if (!items && failed) return <DashError message={failedText} retry={dash.tryAgain} onRetry={onRetry} />;
  return (
    <View style={screen}>
      <StatusBar style="dark" />
      <FlatList
        data={items ?? []}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => renderItem(item, index)}
        contentContainerStyle={[styles.list, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 120 }]}
        ItemSeparatorComponent={Gap}
        ListHeaderComponent={<Text style={styles.title} accessibilityRole="header">{title}</Text>}
        ListEmptyComponent={items
          ? <Text style={styles.empty}>{emptyText}</Text>
          : <Skeleton style={styles.rows}>{Array.from({ length: 6 }, (_, i) => <Fragment key={i}>{placeholder}</Fragment>)}</Skeleton>}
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
  rows: { gap: 10 },
});
