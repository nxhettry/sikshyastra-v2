import { memo } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "./FormField";
import type { SectionProps } from "./types";

export const ReceiptSection = memo(function ReceiptSection({ form, errors, onChange }: SectionProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <FormField
        id="receiptPrefix"
        label="Receipt Prefix *"
        hint={`Preview: ${form.receiptPrefix || "RCT"}-YYYYMMDD-XXX`}
        error={errors.receiptPrefix}
      >
        <Input
          id="receiptPrefix"
          value={form.receiptPrefix}
          onChange={(e) => onChange("receiptPrefix", e.target.value.toUpperCase())}
          placeholder="RCT"
          maxLength={20}
        />
      </FormField>
      <FormField id="receiptFooter" label="Receipt Footer" error={errors.receiptFooter} wide>
        <Textarea
          id="receiptFooter"
          value={form.receiptFooter}
          onChange={(e) => onChange("receiptFooter", e.target.value)}
          placeholder="Thank you for your payment."
          rows={2}
        />
      </FormField>
    </div>
  );
});
