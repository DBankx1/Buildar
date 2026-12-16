import { Field, Label, Note } from "@/components/auth-controls";
import { CountryPicker } from "@/components/country-picker";
import type { OwnerDetails } from "@/lib/owner";
import { setup as t } from "@/strings";

// The About you fields (DM34). The screen owns the values, because the team card shows the city as it's typed.
export function AboutYouForm({ value, onChange }: { value: OwnerDetails; onChange: (patch: Partial<OwnerDetails>) => void }) {
  const cityLabel = value.country === "EU" ? t.cityEurope : t.city;
  return (
    <>
      <Label text={t.email} />
      <Field value={value.email} onChangeText={(email) => onChange({ email })} placeholder={t.emailPlaceholder} accessibilityLabel={t.email}
        keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
      <Label text={t.liveIn} />
      <CountryPicker value={value.country} onChange={(country) => onChange({ country })} />
      <Label text={cityLabel} />
      <Field value={value.city} onChangeText={(city) => onChange({ city })} accessibilityLabel={cityLabel}
        placeholder={value.country === "EU" ? t.cityPlaceholderEurope : ""} autoCapitalize="words" autoComplete="postal-address-locality" maxLength={80} />
      <Label text={t.occupation} />
      <Field value={value.occupation} onChangeText={(occupation) => onChange({ occupation })} placeholder={t.occupationPlaceholder}
        accessibilityLabel={t.occupation} autoCapitalize="sentences" maxLength={80} />
      <Label text={t.dob} />
      <Field value={value.dob} onChangeText={(dob) => onChange({ dob })} placeholder={t.dobPlaceholder} accessibilityLabel={t.dob}
        accessibilityHint={t.dobPlaceholder} keyboardType="numbers-and-punctuation" autoComplete="birthdate-full" maxLength={10} />
      <Note text={t.private} />
    </>
  );
}
