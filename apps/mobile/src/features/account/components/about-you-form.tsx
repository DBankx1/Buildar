import { CountryPicker } from "@/features/account/components/country-picker";
import { DateOfBirthField } from "@/features/account/components/date-of-birth-field";
import type { OwnerDetails } from "@/features/account/repositories/owner-repository";
import { Field, Label, Note } from "@/shared/components/form-controls";
import { LockedField } from "@/shared/components/locked-field";
import { setup as t, you } from "@/strings";

// The About you fields (DM34). The screen owns the values, because the team card shows the city as it's typed.
// `saved` is what's stored: a country or date of birth already saved shows locked (DESIGN UI26).
export function AboutYouForm({ value, saved, onChange }: {
  value: OwnerDetails; saved?: OwnerDetails; onChange: (patch: Partial<OwnerDetails>) => void;
}) {
  const cityLabel = value.country === "EU" ? t.cityEurope : t.city;
  const country = t.countries.find((c) => c.code === saved?.country);
  return (
    <>
      <Label text={t.email} />
      <Field value={value.email} onChangeText={(email) => onChange({ email })} placeholder={t.emailPlaceholder} accessibilityLabel={t.email}
        keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
      <Label text={t.liveIn} />
      {country ? <LockedField label={t.liveIn} value={`${country.flag}  ${country.label}`} lockedA11y={you.locked} />
        : <CountryPicker value={value.country} onChange={(code) => onChange({ country: code })} />}
      <Label text={cityLabel} />
      <Field value={value.city} onChangeText={(city) => onChange({ city })} accessibilityLabel={cityLabel}
        placeholder={value.country === "EU" ? t.cityPlaceholderEurope : ""} autoCapitalize="words" autoComplete="postal-address-locality" maxLength={80} />
      <Label text={t.occupation} />
      <Field value={value.occupation} onChangeText={(occupation) => onChange({ occupation })} placeholder={t.occupationPlaceholder}
        accessibilityLabel={t.occupation} autoCapitalize="sentences" maxLength={80} />
      <Label text={t.dob} />
      {saved?.dob ? <LockedField label={t.dob} value={saved.dob} lockedA11y={you.locked} />
        : <DateOfBirthField value={value.dob} onChange={(dob) => onChange({ dob })} />}
      <Note text={t.private} />
    </>
  );
}
