import { memo } from "react";
import { Input } from "@/components/ui/input";
import { LogoUpload } from "@/components/ui/logo-upload";
import { useAuth } from "@/hooks/useAuth";
import { FormField } from "./FormField";
import type { ProfileLocks, SectionProps } from "./types";

export const IdentitySection = memo(function IdentitySection({
  form,
  errors,
  onChange,
  locks,
}: SectionProps & { locks: ProfileLocks }) {
  const { user } = useAuth();
  const lockTitle = locks.schoolName ? "School name is locked and cannot be changed" : undefined;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <FormField label="School Logo" error={errors.logoUrl} wide>
        <LogoUpload
          value={form.logoUrl}
          onChange={(url) => onChange("logoUrl", url)}
          folder={user?.schoolSlug}
        />
      </FormField>
      <FormField
        id="schoolNamePrefix"
        label="School Name Top Line (optional)"
        hint="Printed in small text above the school name on receipts, invoices and admit cards."
        error={errors.schoolNamePrefix}
        wide
      >
        <Input
          id="schoolNamePrefix"
          value={form.schoolNamePrefix ?? ""}
          onChange={(e) => onChange("schoolNamePrefix", e.target.value)}
          placeholder="e.g. Jay Shree Muktinath"
          disabled={locks.schoolName}
          title={lockTitle}
        />
      </FormField>
      <FormField id="schoolName" label="School Name *" error={errors.schoolName} locked={locks.schoolName} wide>
        <Input
          id="schoolName"
          value={form.schoolName}
          onChange={(e) => onChange("schoolName", e.target.value)}
          placeholder="Your School Name"
          disabled={locks.schoolName}
          title={lockTitle}
        />
      </FormField>
      <FormField id="shortName" label="Short Name" error={errors.shortName}>
        <Input
          id="shortName"
          value={form.shortName}
          onChange={(e) => onChange("shortName", e.target.value)}
          placeholder="e.g. SHS"
          maxLength={30}
        />
      </FormField>
      <FormField id="establishedYear" label="Established Year" error={errors.establishedYear}>
        <Input
          id="establishedYear"
          type="number"
          value={form.establishedYear ?? ""}
          onChange={(e) => onChange("establishedYear", e.target.value ? Number(e.target.value) : undefined)}
          placeholder="e.g. 1998"
          min={1800}
          max={2100}
        />
      </FormField>
      <FormField id="motto" label="Motto" error={errors.motto} wide>
        <Input
          id="motto"
          value={form.motto}
          onChange={(e) => onChange("motto", e.target.value)}
          placeholder="Knowledge is power"
          maxLength={200}
        />
      </FormField>
    </div>
  );
});
