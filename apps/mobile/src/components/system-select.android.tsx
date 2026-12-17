import { DropdownMenu, DropdownMenuItem, Host, RNHostView, Text } from "@expo/ui/jetpack-compose";
import { useState } from "react";
import { Pressable } from "react-native";
import type { SystemSelectProps } from "./system-select";

// Android: the system dropdown menu, opened from our own box.
export function SystemSelect({ label, value, options, onChange, children }: SystemSelectProps) {
  const [open, setOpen] = useState(false);
  const shown = options.find((o) => o.value === value)?.label;
  return (
    <Host matchContents={{ vertical: true }}>
      <DropdownMenu expanded={open} onDismissRequest={() => setOpen(false)}>
        <DropdownMenu.Trigger>
          <RNHostView matchContents={{ vertical: true }}>
            <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={shown ? `${label}, ${shown}` : label}
              accessibilityState={{ expanded: open }}>
              {children}
            </Pressable>
          </RNHostView>
        </DropdownMenu.Trigger>
        <DropdownMenu.Items>
          {options.map((o) => (
            <DropdownMenuItem key={o.value} onClick={() => { onChange(o.value); setOpen(false); }}>
              <DropdownMenuItem.Text><Text>{o.value === value ? `✓  ${o.label}` : o.label}</Text></DropdownMenuItem.Text>
            </DropdownMenuItem>
          ))}
        </DropdownMenu.Items>
      </DropdownMenu>
    </Host>
  );
}
