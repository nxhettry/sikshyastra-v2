import type { SchoolProfileInput } from "@/service/accounting/api";

export type ProfileFieldKey = keyof SchoolProfileInput;
export type ProfileFieldValue = string | number | undefined;

export interface SectionProps {
  form: SchoolProfileInput;
  errors: Record<string, string>;
  onChange: (key: ProfileFieldKey, value: ProfileFieldValue) => void;
}

export interface ProfileLocks {
  schoolName: boolean;
  pan: boolean;
  registration: boolean;
}
