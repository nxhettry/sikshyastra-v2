"use client";

import { memo, useCallback, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFeeSettings, useUpdateFeeSettings } from "@/hooks/useFeeSettings";
import type { FeeSettings } from "@/service/accounting/api";

const PREFIX_PATTERN = /^[A-Z][A-Z0-9]{0,9}$/;
const RESERVED_PREFIXES = new Set(["JV", "PV", "RV", "SV", "PUV", "CV"]);

const settingsError = (s: FeeSettings): string | null => {
  if (!Number.isInteger(s.feeDueDays) || s.feeDueDays < 0 || s.feeDueDays > 90)
    return "Pay-by days must be between 0 and 90.";
  for (const prefix of [s.creditNotePrefix, s.refundPrefix]) {
    if (!PREFIX_PATTERN.test(prefix)) return "Prefixes are 1–10 capital letters or digits, starting with a letter.";
    if (RESERVED_PREFIXES.has(prefix)) return `${prefix} is used by vouchers. Pick another prefix.`;
  }
  if (s.creditNotePrefix === s.refundPrefix) return "Credit note and refund prefixes must differ.";
  return null;
};

const SettingsForm = memo(function SettingsForm({
  saved,
  canManage,
}: {
  saved: FeeSettings;
  canManage: boolean;
}) {
  const [form, setForm] = useState(saved);
  const update = useUpdateFeeSettings();
  const { mutate } = update;

  const error = useMemo(() => settingsError(form), [form]);
  const dirty =
    form.feeDueDays !== saved.feeDueDays ||
    form.creditNotePrefix !== saved.creditNotePrefix ||
    form.refundPrefix !== saved.refundPrefix;

  const submit = useCallback(() => mutate(form), [mutate, form]);
  const disabled = !canManage || update.isPending;

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label className="text-xs">Pay within (days)</Label>
          <Input
            type="number"
            min={0}
            max={90}
            value={form.feeDueDays}
            onChange={(e) => setForm((f) => ({ ...f, feeDueDays: Number(e.target.value) }))}
            disabled={disabled}
            className="h-9"
          />
          <p className="text-[11px] text-gray-400">
            Days after a billing cycle starts before its fees are overdue.
          </p>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Credit note prefix</Label>
          <Input
            value={form.creditNotePrefix}
            onChange={(e) => setForm((f) => ({ ...f, creditNotePrefix: e.target.value.toUpperCase() }))}
            disabled={disabled}
            className="h-9"
          />
          <p className="text-[11px] text-gray-400">e.g. {form.creditNotePrefix || "CN"}-FY-0001</p>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Refund prefix</Label>
          <Input
            value={form.refundPrefix}
            onChange={(e) => setForm((f) => ({ ...f, refundPrefix: e.target.value.toUpperCase() }))}
            disabled={disabled}
            className="h-9"
          />
          <p className="text-[11px] text-gray-400">e.g. {form.refundPrefix || "RF"}-FY-0001</p>
        </div>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      {canManage && dirty && (
        <div className="flex justify-end">
          <Button size="sm" onClick={submit} disabled={Boolean(error) || update.isPending} className="gap-1">
            {update.isPending && <Loader2 className="h-3 w-3 animate-spin" />}
            Save settings
          </Button>
        </div>
      )}
    </div>
  );
});

export function FeeSettingsCard({ canManage }: { canManage: boolean }) {
  const { data, isLoading } = useFeeSettings();

  return (
    <div className="space-y-3">
      <div>
        <h4 className="text-sm font-semibold text-gray-900 dark:text-white">Due dates &amp; numbering</h4>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          When fees fall due and how credit notes and refunds are numbered.
        </p>
      </div>
      {isLoading || !data ? (
        <p className="flex items-center gap-1 text-xs text-gray-400">
          <Loader2 className="h-3 w-3 animate-spin" /> Loading…
        </p>
      ) : (
        <SettingsForm
          key={`${data.feeDueDays}|${data.creditNotePrefix}|${data.refundPrefix}`}
          saved={data}
          canManage={canManage}
        />
      )}
    </div>
  );
}
