"use client";

import { memo, useCallback, useMemo, useState } from "react";
import { FileMinus, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreditablePeriods, useIssueCreditNote } from "@/hooks/useStudentFeeLedger";
import { formatRs } from "../scholarship-constants";
import { SideSheet } from "./SideSheet";

export const IssueCreditNoteSheet = memo(function IssueCreditNoteSheet({
  studentId,
  onClose,
}: {
  studentId: string;
  onClose: () => void;
}) {
  const { data: billed = [], isLoading } = useCreditablePeriods(studentId);
  const [period, setPeriod] = useState("");
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [reason, setReason] = useState("");
  const issue = useIssueCreditNote(studentId);
  const { mutate } = issue;

  const heads = useMemo(() => billed.find((p) => p.period === period)?.heads ?? [], [billed, period]);

  const lines = useMemo(
    () =>
      heads
        .map((h) => ({ headKey: h.headKey, amount: Number(amounts[h.headKey]) || 0, max: h.amount }))
        .filter((l) => l.amount > 0),
    [heads, amounts],
  );
  const total = lines.reduce((s, l) => s + l.amount, 0);
  const overLimit = lines.some((l) => l.amount > l.max);
  const canSubmit = Boolean(period) && lines.length > 0 && !overLimit && reason.trim().length > 0;

  const selectPeriod = useCallback((value: string) => {
    setPeriod(value);
    setAmounts({});
  }, []);
  const setAmount = useCallback(
    (headKey: string, value: string) => setAmounts((prev) => ({ ...prev, [headKey]: value })),
    [],
  );
  const submit = useCallback(
    () =>
      mutate(
        {
          period,
          reason: reason.trim(),
          lines: lines.map(({ headKey, amount }) => ({ headKey, amount })),
        },
        { onSuccess: onClose },
      ),
    [mutate, period, reason, lines, onClose],
  );

  return (
    <SideSheet
      title="Issue Credit Note"
      onClose={onClose}
      footer={
        <Button onClick={submit} disabled={!canSubmit || issue.isPending} className="w-full gap-2">
          {issue.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
          <FileMinus className="w-4 h-4" /> Issue {total > 0 ? formatRs(total) : ""}
        </Button>
      }
    >
      <p className="text-[11px] text-gray-500">
        Reduces fees already billed. Anything already paid for them becomes advance credit.
      </p>
      <div className="space-y-1.5">
        <Label className="text-xs font-medium">Bill</Label>
        <Select value={period} onValueChange={selectPeriod}>
          <SelectTrigger className="h-9">
            <SelectValue
              placeholder={isLoading ? "Loading…" : billed.length ? "Select a billed period" : "Nothing left to credit"}
            />
          </SelectTrigger>
          <SelectContent>
            {billed.map((p) => (
              <SelectItem key={p.period} value={p.period}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {heads.length > 0 && (
        <div className="space-y-2">
          <Label className="text-xs font-medium">Credit per fee head</Label>
          {heads.map((h) => {
            const value = amounts[h.headKey] ?? "";
            const over = (Number(value) || 0) > h.amount;
            return (
              <div key={h.headKey} className="flex items-center gap-2">
                <span className="flex-1 text-xs text-gray-700">
                  {h.label}
                  <span className="block text-[10px] text-gray-400">up to {formatRs(h.amount)}</span>
                </span>
                <Input
                  type="number"
                  min={0}
                  max={h.amount}
                  value={value}
                  onChange={(e) => setAmount(h.headKey, e.target.value)}
                  className={`h-8 w-28 text-sm ${over ? "border-red-400" : ""}`}
                />
              </div>
            );
          })}
        </div>
      )}

      <div className="space-y-1.5">
        <Label className="text-xs font-medium">
          Reason <span className="text-red-500">*</span>
        </Label>
        <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} className="text-sm" />
      </div>
    </SideSheet>
  );
});
