"use client";

import { memo, useCallback, useState } from "react";
import { Banknote, Loader2 } from "lucide-react";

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
import { useRefundAdvance } from "@/hooks/useStudentFeeLedger";
import type { ReceiptPaymentMethod } from "@/service/accounting/api";
import { formatRs } from "../scholarship-constants";
import { SideSheet } from "./SideSheet";

export const REFUND_METHODS: { value: ReceiptPaymentMethod; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "online", label: "Online" },
  { value: "other", label: "Other" },
];

export const RefundAdvanceSheet = memo(function RefundAdvanceSheet({
  studentId,
  advanceCredit,
  onClose,
}: {
  studentId: string;
  advanceCredit: number;
  onClose: () => void;
}) {
  const [amount, setAmount] = useState(String(advanceCredit));
  const [paymentMethod, setPaymentMethod] = useState<ReceiptPaymentMethod>("cash");
  const [reference, setReference] = useState("");
  const [reason, setReason] = useState("");
  const refund = useRefundAdvance(studentId);
  const { mutate } = refund;

  const value = Number(amount) || 0;
  const valid = value > 0 && value <= advanceCredit && reason.trim().length > 0;

  const submit = useCallback(
    () =>
      mutate(
        { amount: value, paymentMethod, reference: reference.trim() || undefined, reason: reason.trim() },
        { onSuccess: onClose },
      ),
    [mutate, value, paymentMethod, reference, reason, onClose],
  );

  return (
    <SideSheet
      title="Refund Advance Credit"
      onClose={onClose}
      footer={
        <Button onClick={submit} disabled={!valid || refund.isPending} className="w-full gap-2">
          {refund.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
          <Banknote className="w-4 h-4" /> Refund {value > 0 ? formatRs(value) : ""}
        </Button>
      }
    >
      <p className="text-[11px] text-gray-500">
        Pays back money held as advance credit ({formatRs(advanceCredit)} available).
      </p>
      <div className="space-y-1.5">
        <Label className="text-xs font-medium">Amount</Label>
        <Input
          type="number"
          min={0}
          max={advanceCredit}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className={`h-9 ${value > advanceCredit ? "border-red-400" : ""}`}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Paid by</Label>
          <Select value={paymentMethod} onValueChange={(v: ReceiptPaymentMethod) => setPaymentMethod(v)}>
            <SelectTrigger className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {REFUND_METHODS.map((m) => (
                <SelectItem key={m.value} value={m.value}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Reference</Label>
          <Input value={reference} onChange={(e) => setReference(e.target.value)} className="h-9" />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs font-medium">
          Reason <span className="text-red-500">*</span>
        </Label>
        <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} className="text-sm" />
      </div>
    </SideSheet>
  );
});
