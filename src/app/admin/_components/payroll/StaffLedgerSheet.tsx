"use client";

import { useMemo, useState } from "react";
import { Loader2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { usePayrollPeriods, useReverseAccrual, useReverseJournal, useStaffLedger } from "@/hooks/usePayroll";
import type { StaffPayrollRow } from "@/service/payroll/types";
import { bsSuffix } from "@/lib/bs-format";

interface StaffLedgerSheetProps {
  staff: StaffPayrollRow | null;
  onOpenChange: (open: boolean) => void;
}

export function StaffLedgerSheet({ staff, onOpenChange }: StaffLedgerSheetProps) {
  const [reversingId, setReversingId] = useState<string | null>(null);
  const { data: ledger, isLoading } = useStaffLedger(staff?.userId);
  const { data: periods } = usePayrollPeriods(staff?.userId);
  const reverseJournal = useReverseJournal();
  const reverseAccrual = useReverseAccrual();

  // Accrual entries have a PayrollPeriod row keyed off the same journal entry —
  // reversing those must go through reverseAccrual so the period is cleared
  // too, otherwise the month stays stuck as "already accrued".
  const periodIdByJournalEntry = useMemo(
    () => new Map((periods ?? []).map((p) => [p.journalEntryId, p.id])),
    [periods],
  );

  const handleReverse = async (journalEntryId: string) => {
    if (!staff) return;
    setReversingId(journalEntryId);
    try {
      const periodId = periodIdByJournalEntry.get(journalEntryId);
      if (periodId) {
        await reverseAccrual.mutateAsync({ periodId, userId: staff.userId });
      } else {
        await reverseJournal.mutateAsync({ journalEntryId, userId: staff.userId });
      }
    } finally {
      setReversingId(null);
    }
  };

  return (
    <Sheet open={!!staff} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>Staff Ledger — {staff?.fullname}</SheetTitle>
          <SheetDescription>
            Salary, bonus, advance, and loan activity, oldest first.
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 space-y-2 overflow-y-auto px-4">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
            </div>
          ) : !ledger || ledger.entries.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">No transactions yet.</p>
          ) : (
            <div className="space-y-2">
              {ledger.entries.map((entry, index) => (
                <div
                  key={`${entry.journalEntryId}-${index}`}
                  className="flex items-start justify-between gap-3 rounded-md border p-3 text-sm dark:border-gray-700"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{entry.voucherNumber}</span>
                      <Badge variant="outline">{entry.account.name}</Badge>
                      {entry.isReversed && <Badge variant="destructive">Reversed</Badge>}
                    </div>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {new Date(entry.date).toLocaleDateString()}{bsSuffix(entry.date)} · {entry.description || "—"}
                    </p>
                    <p className="mt-1 text-xs">
                      {entry.debit > 0 && <span className="text-red-600">Dr {entry.debit.toFixed(2)}</span>}
                      {entry.credit > 0 && (
                        <span className="text-green-600">Cr {entry.credit.toFixed(2)}</span>
                      )}
                      <span className="ml-2 text-gray-500">Balance: {entry.balance.toFixed(2)}</span>
                    </p>
                  </div>
                  {!entry.isReversed && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="shrink-0"
                      disabled={reversingId === entry.journalEntryId}
                      onClick={() => handleReverse(entry.journalEntryId)}
                    >
                      {reversingId === entry.journalEntryId ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Undo2 className="h-4 w-4" />
                      )}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
