import { Host, Menu, Picker, RNHostView, Text } from "@expo/ui/swift-ui";
import { tag } from "@expo/ui/swift-ui/modifiers";
import type { SystemSelectProps } from "./system-select";

// iOS: the system menu, opened from our own box; the current choice carries the system tick.
export function SystemSelect({ value, options, onChange, children }: SystemSelectProps) {
  return (
    <Host matchContents={{ vertical: true }}>
      <Menu label={<RNHostView matchContents={{ vertical: true }}>{children}</RNHostView>}>
        <Picker selection={value} onSelectionChange={(v: string) => onChange(v)}>
          {options.map((o) => <Text key={o.value} modifiers={[tag(o.value)]}>{o.label}</Text>)}
        </Picker>
      </Menu>
    </Host>
  );
}
