"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { PaymentAccountSelect } from "./PaymentAccountSelect";
import { useBulkPay, useStaffPayrollList } from "@/hooks/usePayroll";

interface BulkPaySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BulkPaySheet({ open, onOpenChange }: BulkPaySheetProps) {
  const [paymentAccountId, setPaymentAccountId] = useState("");
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [amounts, setAmounts] = useState<Record<string, string>>({});

  const { data: rows, isLoading } = useStaffPayrollList();
  const bulkPay = useBulkPay();

  const eligible = useMemo(() => (rows ?? []).filter((row) => row.salaryPayable > 0.01), [rows]);

  useEffect(() => {
    if (!open) return;
    const nextSelected: Record<string, boolean> = {};
    const nextAmounts: Record<string, string> = {};
    eligible.forEach((row) => {
      nextSelected[row.userId] = true;
      nextAmounts[row.userId] = String(row.salaryPayable);
    });
    setSelected(nextSelected);
    setAmounts(nextAmounts);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const selectedCount = Object.values(selected).filter(Boolean).length;

  const handleSubmit = async () => {
    if (!paymentAccountId) return;
    const entries = eligible
      .filter((row) => selected[row.userId])
      .map((row) => ({ userId: row.userId, amount: Number(amounts[row.userId]) || 0 }))
      .filter((entry) => entry.amount > 0);
    if (entries.length === 0) return;
    await bulkPay.mutateAsync({ paymentAccountId, entries });
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>Bulk Salary Payment</SheetTitle>
          <SheetDescription>
            Pays each selected staff member up to their outstanding salary payable balance.
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 space-y-4 overflow-y-auto px-4">
          <div className="space-y-1.5">
            <PaymentAccountSelect value={paymentAccountId} onChange={setPaymentAccountId} placeholder="Pay from…" />
          </div>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
            </div>
          ) : eligible.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">No outstanding salary dues.</p>
          ) : (
            <div className="space-y-2">
              {eligible.map((row) => (
                <div
                  key={row.userId}
                  className="flex items-center gap-3 rounded-md border p-3 dark:border-gray-700"
                >
                  <Checkbox
                    checked={!!selected[row.userId]}
                    onCheckedChange={(checked) =>
                      setSelected((prev) => ({ ...prev, [row.userId]: checked === true }))
                    }
                  />
                  <div className="flex-1">
                    <p className="text-sm font-medium">{row.fullname}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Payable: {row.salaryPayable.toFixed(2)}
                    </p>
                  </div>
                  <Input
                    type="number"
                    min="0"
                    max={row.salaryPayable}
                    className="w-32"
                    value={amounts[row.userId] ?? ""}
                    onChange={(e) =>
                      setAmounts((prev) => ({ ...prev, [row.userId]: e.target.value }))
                    }
                    disabled={!selected[row.userId]}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
        <SheetFooter>
          <div className="flex items-center justify-between gap-2">
            <Badge variant="secondary">{selectedCount} selected</Badge>
            <Button onClick={handleSubmit} disabled={bulkPay.isPending || selectedCount === 0 || !paymentAccountId}>
              {bulkPay.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Pay Selected
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
