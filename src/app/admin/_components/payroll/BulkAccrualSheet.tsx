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
import { currentBsYear } from "@/app/admin/accounting/lib/bs-format";
import { toBsFromAd } from "@/lib/calendar-date";
import { BsMonthYearPicker } from "./BsMonthYearPicker";
import { useAccrualBoard, useBulkAccrual } from "@/hooks/usePayroll";

interface BulkAccrualSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BulkAccrualSheet({ open, onOpenChange }: BulkAccrualSheetProps) {
  const [bsYear, setBsYear] = useState(currentBsYear());
  const [bsMonth, setBsMonth] = useState(() => (toBsFromAd(new Date())?.month ?? 0) + 1);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [amounts, setAmounts] = useState<Record<string, string>>({});

  const { data: board, isLoading } = useAccrualBoard(bsYear, bsMonth, open);
  const bulkAccrual = useBulkAccrual();

  const eligible = useMemo(
    () => (board ?? []).filter((row) => !row.alreadyAccrued && row.monthlySalary > 0),
    [board],
  );

  useEffect(() => {
    if (!open) return;
    const nextSelected: Record<string, boolean> = {};
    const nextAmounts: Record<string, string> = {};
    eligible.forEach((row) => {
      nextSelected[row.userId] = true;
      nextAmounts[row.userId] = String(row.monthlySalary);
    });
    setSelected(nextSelected);
    setAmounts(nextAmounts);
    // Re-seed selection only when the sheet opens or the period changes, not on every board refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, bsYear, bsMonth]);

  const selectedCount = Object.values(selected).filter(Boolean).length;

  const handleSubmit = async () => {
    const entries = eligible
      .filter((row) => selected[row.userId])
      .map((row) => ({
        userId: row.userId,
        grossSalary: Number(amounts[row.userId]) || row.monthlySalary,
        tds: row.monthlyTds,
        employeePf: row.monthlyEmployeePf,
        employeeSsf: row.monthlyEmployeeSsf,
        employerPf: row.monthlyEmployerPf,
        employerSsf: row.monthlyEmployerSsf,
      }));
    if (entries.length === 0) return;
    await bulkAccrual.mutateAsync({ bsYear, bsMonth, entries });
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>Bulk Salary Accrual</SheetTitle>
          <SheetDescription>
            Select the staff to accrue this BS month. Rows already accrued or with no salary set
            are hidden.
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 space-y-4 overflow-y-auto px-4">
          <BsMonthYearPicker
            bsYear={bsYear}
            bsMonth={bsMonth}
            onChange={(v) => {
              setBsYear(v.bsYear);
              setBsMonth(v.bsMonth);
            }}
          />
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
            </div>
          ) : eligible.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">
              No staff eligible for accrual this month.
            </p>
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
                    <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">{row.role}</p>
                  </div>
                  <Input
                    type="number"
                    min="0"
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
            <Button onClick={handleSubmit} disabled={bulkAccrual.isPending || selectedCount === 0}>
              {bulkAccrual.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Run Accrual
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
