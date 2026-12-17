import type { ReactElement } from "react";
import { View } from "react-native";

export type SelectOption = { value: string; label: string };
export type SystemSelectProps = {
  label: string; value: string; options: SelectOption[]; onChange: (value: string) => void;
  children: ReactElement; // the box people see; the system menu opens from it
};

// Web (the preview): the browser's own select, laid invisibly over our box. iOS and Android have their own files.
export function SystemSelect({ label, value, options, onChange, children }: SystemSelectProps) {
  return (
    <View>
      {children}
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} style={overlay}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </View>
  );
}

const overlay = { position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0, cursor: "pointer" } as const;
