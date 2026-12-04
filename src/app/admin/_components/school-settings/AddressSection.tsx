import { memo } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "./FormField";
import type { SectionProps } from "./types";

export const AddressSection = memo(function AddressSection({ form, errors, onChange }: SectionProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <FormField
        id="address"
        label="Legacy Address (free-form, used in old receipts)"
        hint="Kept separate — detailed fields below do not auto-populate this."
        error={errors.address}
        wide
      >
        <Textarea
          id="address"
          value={form.address}
          onChange={(e) => onChange("address", e.target.value)}
          placeholder="Street address as shown on receipts"
          rows={2}
        />
      </FormField>
      <FormField id="city" label="City" error={errors.city}>
        <Input id="city" value={form.city} onChange={(e) => onChange("city", e.target.value)} placeholder="Birtamod" />
      </FormField>
      <FormField id="state" label="State / Province" error={errors.state}>
        <Input id="state" value={form.state} onChange={(e) => onChange("state", e.target.value)} placeholder="Koshi" />
      </FormField>
      <FormField id="zipCode" label="ZIP Code" error={errors.zipCode}>
        <Input id="zipCode" value={form.zipCode} onChange={(e) => onChange("zipCode", e.target.value)} placeholder="57200" />
      </FormField>
      <FormField id="country" label="Country" error={errors.country}>
        <Input id="country" value={form.country} onChange={(e) => onChange("country", e.target.value)} placeholder="Nepal" />
      </FormField>
    </div>
  );
});
