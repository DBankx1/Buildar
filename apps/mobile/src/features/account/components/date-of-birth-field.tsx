import { ChevronDown } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { joinDob, splitDob } from "@/features/account/utils/dob";
import { SystemSelect, type SelectOption } from "@/shared/components/system-select";
import { setup as t } from "@/strings";
import { color, radius, type } from "@/theme";

type Part = "day" | "month" | "year";

const PARTS = ["day", "month", "year"] as const;
const pad = (n: number) => String(n).padStart(2, "0");
const LABEL: Record<Part, string> = { day: t.dobDay, month: t.dobMonth, year: t.dobYear };
// The first option is the part's name with no value, so a part can be cleared again; the field is optional.
const OPTIONS: Record<Part, SelectOption[]> = {
  day: [{ value: "", label: t.dobDay }, ...Array.from({ length: 31 }, (_, i) => ({ value: pad(i + 1), label: String(i + 1) }))],
  month: [{ value: "", label: t.dobMonth }, ...t.months.map((label, i) => ({ value: pad(i + 1), label }))],
  year: [{ value: "", label: t.dobYear }, ...Array.from({ length: new Date().getFullYear() - 1919 }, (_, i) => ({ value: String(1920 + i), label: String(1920 + i) }))],
};

// Date of birth as three system dropdowns on purple: day, month by name, and year from 1920.
export function DateOfBirthField({ value, onChange }: { value: string; onChange: (dob: string) => void }) {
  const parts = splitDob(value);
  return (
    <View style={styles.row}>
      {PARTS.map((part) => {
        const shown = parts[part] ? OPTIONS[part].find((o) => o.value === parts[part])?.label : undefined;
        return (
          <View key={part} style={styles[part]}>
            <SystemSelect label={LABEL[part]} value={parts[part]} options={OPTIONS[part]}
              onChange={(v) => { const next = { ...parts, [part]: v }; onChange(joinDob(next.day, next.month, next.year)); }}>
              <View style={styles.box}>
                <Text style={[styles.boxText, !shown && styles.placeholder]} numberOfLines={1}>{shown ?? LABEL[part]}</Text>
                <ChevronDown size={18} color={color.purple} aria-hidden />
              </View>
            </SystemSelect>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10 },
  day: { flex: 1, minWidth: 0 },
  month: { flex: 1.75, minWidth: 0 },
  year: { flex: 1.35, minWidth: 0 },
  box: {
    minHeight: 56, borderRadius: radius, backgroundColor: color.white, // grows with large text, like Field; 56 dp clears UI19 rule 8
    flexDirection: "row", alignItems: "center", gap: 4, paddingLeft: 14, paddingRight: 10,
  },
  boxText: { flex: 1, fontSize: type.input, color: color.ink },
  placeholder: { color: color.cement },
});
