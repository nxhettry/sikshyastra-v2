import { memo } from "react";
import { Input } from "@/components/ui/input";
import { FormField } from "./FormField";
import type { ProfileLocks, SectionProps } from "./types";

export const ContactSection = memo(function ContactSection({
  form,
  errors,
  onChange,
  locks,
}: SectionProps & { locks: ProfileLocks }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <FormField id="phone" label="Primary Phone" error={errors.phone}>
        <Input id="phone" value={form.phone} onChange={(e) => onChange("phone", e.target.value)} placeholder="9800000000" />
      </FormField>
      <FormField id="secondaryPhone" label="Secondary Phone" error={errors.secondaryPhone}>
        <Input id="secondaryPhone" value={form.secondaryPhone} onChange={(e) => onChange("secondaryPhone", e.target.value)} placeholder="Optional" />
      </FormField>
      <FormField id="email" label="Email" error={errors.email}>
        <Input id="email" type="email" value={form.email} onChange={(e) => onChange("email", e.target.value)} placeholder="info@school.edu.np" />
      </FormField>
      <FormField id="supportEmail" label="Support Email" error={errors.supportEmail}>
        <Input id="supportEmail" type="email" value={form.supportEmail} onChange={(e) => onChange("supportEmail", e.target.value)} placeholder="support@school.edu.np" />
      </FormField>
      <FormField id="website" label="Website" error={errors.website} wide>
        <Input id="website" value={form.website} onChange={(e) => onChange("website", e.target.value)} placeholder="https://school.edu.np" />
      </FormField>
      <FormField id="pan" label="PAN" error={errors.pan} locked={locks.pan}>
        <Input
          id="pan"
          value={form.pan}
          onChange={(e) => onChange("pan", e.target.value)}
          placeholder="PAN number"
          disabled={locks.pan}
          title={locks.pan ? "PAN is locked after setup and cannot be changed" : undefined}
        />
      </FormField>
      <FormField id="registrationNo" label="Registration No." error={errors.registrationNo} locked={locks.registration}>
        <Input
          id="registrationNo"
          value={form.registrationNo}
          onChange={(e) => onChange("registrationNo", e.target.value)}
          placeholder="Registration number"
          disabled={locks.registration}
          title={locks.registration ? "Registration number is locked after setup and cannot be changed" : undefined}
        />
      </FormField>
    </div>
  );
});
