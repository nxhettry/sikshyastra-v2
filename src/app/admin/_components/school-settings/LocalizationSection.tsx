import { memo } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormField } from "./FormField";
import type { CalendarSystem } from "@/lib/calendar";
import type { ProfileFieldKey, SectionProps } from "./types";

const TIMEZONES = [
  "Asia/Kathmandu",
  "Asia/Kolkata",
  "Asia/Dhaka",
  "Asia/Dubai",
  "UTC",
  "Asia/Tokyo",
  "Asia/Singapore",
  "Europe/London",
  "America/New_York",
];
const CURRENCIES = ["NPR", "INR", "USD", "EUR", "GBP", "AUD"];
const DATE_FORMATS = ["YYYY-MM-DD", "DD/MM/YYYY", "MM/DD/YYYY", "DD-MM-YYYY"];
const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "ne", label: "Nepali" },
  { value: "hi", label: "Hindi" },
];

const CALENDAR_SYSTEM_OPTIONS: Array<{ value: CalendarSystem; label: string }> = [
  { value: "AD", label: "AD (Gregorian)" },
  { value: "BS", label: "BS (Bikram Sambat)" },
];

const toOptions = (values: string[]) => values.map((v) => ({ value: v, label: v }));

const FIELDS: Array<{
  key: ProfileFieldKey;
  label: string;
  placeholder: string;
  options: Array<{ value: string; label: string }>;
  hint?: string;
}> = [
  {
    key: "calendarSystem",
    label: "Calendar System",
    placeholder: "Select calendar",
    options: CALENDAR_SYSTEM_OPTIONS,
    hint: "Months, attendance reports and dates across the app follow this calendar.",
  },
  { key: "timezone", label: "Timezone", placeholder: "Select timezone", options: toOptions(TIMEZONES) },
  { key: "currency", label: "Currency", placeholder: "Select currency", options: toOptions(CURRENCIES) },
  { key: "dateFormat", label: "Date Format", placeholder: "Select format", options: toOptions(DATE_FORMATS) },
  { key: "language", label: "Language", placeholder: "Select language", options: LANGUAGES },
];

export const LocalizationSection = memo(function LocalizationSection({ form, errors, onChange }: SectionProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {FIELDS.map(({ key, label, placeholder, options, hint }) => (
        <FormField key={key} label={label} error={errors[key]} hint={hint}>
          <Select value={form[key] as string} onValueChange={(v) => onChange(key, v)}>
            <SelectTrigger>
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
              {options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      ))}
    </div>
  );
});
