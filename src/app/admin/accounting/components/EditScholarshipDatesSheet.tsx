"use client";

import { memo, useCallback, useState } from "react";
import { CalendarRange, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DualDateInput } from "@/components/DualDateInput";
import { useUpdateScholarshipDates } from "@/hooks/useScholarships";
import { toDayKey } from "@/lib/calendar";
import type { ScholarshipApplyFrom, StudentScholarship } from "@/service/accounting/api";
import { APPLY_FROM_OPTIONS } from "./scholarship-constants";
import { SideSheet } from "./student-fees/SideSheet";

interface Props {
  studentId: string;
  award: StudentScholarship;
  onClose: () => void;
}

/** Moves an active scholarship's window; the server snaps it to whole billing cycles. */
export const EditScholarshipDatesSheet = memo(function EditScholarshipDatesSheet({
  studentId,
  award,
  onClose,
}: Props) {
  const [validFrom, setValidFrom] = useState(() => toDayKey(award.validFrom) ?? "");
  const [validUntil, setValidUntil] = useState(() => toDayKey(award.validUntil) ?? "");
  const [untilGraduation, setUntilGraduation] = useState(!award.validUntil);
  const [applyFrom, setApplyFrom] = useState<ScholarshipApplyFrom>("UNPAID_ONLY");
  const update = useUpdateScholarshipDates(studentId);
  const { mutate } = update;

  const endBeforeStart = !untilGraduation && Boolean(validUntil) && validUntil < validFrom;
  const canSubmit = Boolean(validFrom) && (untilGraduation || Boolean(validUntil)) && !endBeforeStart;

  const submit = useCallback(
    () =>
      mutate(
        {
          id: award.id,
          data: { validFrom, validUntil: untilGraduation ? null : validUntil, applyFrom },
        },
        { onSuccess: onClose },
      ),
    [mutate, award.id, validFrom, validUntil, untilGraduation, applyFrom, onClose],
  );

  return (
    <SideSheet
      title="Edit Scholarship Dates"
      onClose={onClose}
      footer={
        <Button onClick={submit} disabled={!canSubmit || update.isPending} className="w-full gap-2">
          {update.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
          <CalendarRange className="w-4 h-4" /> Save dates
        </Button>
      }
    >
      <p className="text-[11px] text-gray-500">
        {award.scheme?.name ?? "Scholarship"}: dates are rounded out to whole billing cycles of the
        student&apos;s course. Discounts on bills that fall outside the new dates are taken back.
      </p>

      <div className="space-y-1.5">
        <Label className="text-xs font-medium">From</Label>
        <DualDateInput value={validFrom} onChange={setValidFrom} defaultMode="BS" />
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-medium">Until</Label>
        <label className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
          <Checkbox checked={untilGraduation} onCheckedChange={(v) => setUntilGraduation(Boolean(v))} />
          Until graduation
        </label>
        {!untilGraduation && <DualDateInput value={validUntil} onChange={setValidUntil} defaultMode="BS" />}
        {endBeforeStart && <p className="text-[11px] text-red-500">End date cannot be before the start date.</p>}
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-medium">Already-billed periods newly covered</Label>
        <Select value={applyFrom} onValueChange={(v: ScholarshipApplyFrom) => setApplyFrom(v)}>
          <SelectTrigger className="h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {APPLY_FROM_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-[11px] text-gray-400">
          {APPLY_FROM_OPTIONS.find((o) => o.value === applyFrom)?.hint}
        </p>
      </div>
    </SideSheet>
  );
});
