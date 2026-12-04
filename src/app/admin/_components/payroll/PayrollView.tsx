"use client";

import { useMemo, useState } from "react";
import { Loader2, MoreVertical, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePermission } from "@/hooks/usePermission";
import { useStaffPayrollList } from "@/hooks/usePayroll";
import type { StaffPayrollRow } from "@/service/payroll/types";
import { SalaryProfileDialog } from "./SalaryProfileDialog";
import { AccrualDialog } from "./AccrualDialog";
import { PaySalaryDialog } from "./PaySalaryDialog";
import { CashMoveDialog, type CashMoveKind } from "./CashMoveDialog";
import { BulkAccrualSheet } from "./BulkAccrualSheet";
import { BulkPaySheet } from "./BulkPaySheet";
import { StaffLedgerSheet } from "./StaffLedgerSheet";

type ActiveDialog =
  | { kind: "profile"; staff: StaffPayrollRow }
  | { kind: "accrual"; staff: StaffPayrollRow }
  | { kind: "pay"; staff: StaffPayrollRow }
  | { kind: "ledger"; staff: StaffPayrollRow }
  | { kind: CashMoveKind; staff: StaffPayrollRow }
  | null;

export function PayrollView() {
  const { has } = usePermission();
  const canManage = has("payroll:manage");

  const { data: rows, isLoading, error } = useStaffPayrollList();
  const [search, setSearch] = useState("");
  const [activeDialog, setActiveDialog] = useState<ActiveDialog>(null);
  const [bulkAccrualOpen, setBulkAccrualOpen] = useState(false);
  const [bulkPayOpen, setBulkPayOpen] = useState(false);

  const filteredRows = useMemo(() => {
    if (!rows) return [];
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (row) => row.fullname.toLowerCase().includes(q) || row.role.toLowerCase().includes(q),
    );
  }, [rows, search]);

  const totals = useMemo(() => {
    return (rows ?? []).reduce(
      (acc, row) => ({
        payable: acc.payable + row.salaryPayable,
        advance: acc.advance + row.advanceOutstanding,
        loan: acc.loan + row.loanOutstanding,
      }),
      { payable: 0, advance: 0, loan: 0 },
    );
  }, [rows]);

  const cashMoveKinds: CashMoveKind[] = ["bonus", "advance", "recoverAdvance", "loan", "repayLoan"];
  const cashMoveStaff =
    activeDialog && cashMoveKinds.includes(activeDialog.kind as CashMoveKind) ? activeDialog.staff : null;
  const cashMoveKind =
    activeDialog && cashMoveKinds.includes(activeDialog.kind as CashMoveKind)
      ? (activeDialog.kind as CashMoveKind)
      : null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="p-4 dark:bg-gray-800 dark:border-gray-700">
          <p className="text-xs text-gray-500 dark:text-gray-400">Total Salary Payable</p>
          <p className="text-xl font-bold">{totals.payable.toFixed(2)}</p>
        </Card>
        <Card className="p-4 dark:bg-gray-800 dark:border-gray-700">
          <p className="text-xs text-gray-500 dark:text-gray-400">Outstanding Advances</p>
          <p className="text-xl font-bold">{totals.advance.toFixed(2)}</p>
        </Card>
        <Card className="p-4 dark:bg-gray-800 dark:border-gray-700">
          <p className="text-xs text-gray-500 dark:text-gray-400">Outstanding Loans</p>
          <p className="text-xl font-bold">{totals.loan.toFixed(2)}</p>
        </Card>
      </div>

      <Card className="p-4 dark:bg-gray-800 dark:border-gray-700">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 md:max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              className="pl-9"
              placeholder="Search staff…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {canManage && (
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setBulkAccrualOpen(true)}>
                Bulk Accrual
              </Button>
              <Button variant="outline" onClick={() => setBulkPayOpen(true)}>
                Bulk Pay
              </Button>
            </div>
          )}
        </div>
      </Card>

      <Card className="dark:bg-gray-800 dark:border-gray-700">
        {isLoading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
          </div>
        ) : error ? (
          <p className="py-10 text-center text-sm text-red-500">Failed to load staff payroll.</p>
        ) : filteredRows.length === 0 ? (
          <p className="py-10 text-center text-sm text-gray-500">No staff found.</p>
        ) : (
          <div className="divide-y dark:divide-gray-700">
            {filteredRows.map((row) => (
              <div
                key={row.userId}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <button
                  type="button"
                  className="min-w-0 flex-1 text-left"
                  onClick={() => setActiveDialog({ kind: "ledger", staff: row })}
                >
                  <p className="truncate font-medium text-gray-900 dark:text-white">{row.fullname}</p>
                  <p className="text-xs capitalize text-gray-500 dark:text-gray-400">{row.role}</p>
                </button>
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Monthly Salary</p>
                    <p className="font-medium">{row.monthlySalary.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Payable</p>
                    <p className="font-medium">{row.salaryPayable.toFixed(2)}</p>
                  </div>
                  {row.advanceOutstanding > 0.01 && (
                    <Badge variant="outline">Advance: {row.advanceOutstanding.toFixed(2)}</Badge>
                  )}
                  {row.loanOutstanding > 0.01 && (
                    <Badge variant="outline">Loan: {row.loanOutstanding.toFixed(2)}</Badge>
                  )}
                </div>
                {canManage && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setActiveDialog({ kind: "profile", staff: row })}>
                        Set Salary
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setActiveDialog({ kind: "accrual", staff: row })}>
                        Run Accrual
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setActiveDialog({ kind: "pay", staff: row })}>
                        Pay Salary
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setActiveDialog({ kind: "bonus", staff: row })}>
                        Record Bonus
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setActiveDialog({ kind: "advance", staff: row })}>
                        Give Advance
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setActiveDialog({ kind: "recoverAdvance", staff: row })}
                      >
                        Recover Advance
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setActiveDialog({ kind: "loan", staff: row })}>
                        Give Loan
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setActiveDialog({ kind: "repayLoan", staff: row })}>
                        Repay Loan
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setActiveDialog({ kind: "ledger", staff: row })}>
                        View Ledger
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      <SalaryProfileDialog
        staff={activeDialog?.kind === "profile" ? activeDialog.staff : null}
        onOpenChange={(open) => !open && setActiveDialog(null)}
      />
      <AccrualDialog
        staff={activeDialog?.kind === "accrual" ? activeDialog.staff : null}
        onOpenChange={(open) => !open && setActiveDialog(null)}
      />
      <PaySalaryDialog
        staff={activeDialog?.kind === "pay" ? activeDialog.staff : null}
        onOpenChange={(open) => !open && setActiveDialog(null)}
      />
      <CashMoveDialog
        staff={cashMoveStaff}
        kind={cashMoveKind}
        onOpenChange={(open) => !open && setActiveDialog(null)}
      />
      <StaffLedgerSheet
        staff={activeDialog?.kind === "ledger" ? activeDialog.staff : null}
        onOpenChange={(open) => !open && setActiveDialog(null)}
      />
      <BulkAccrualSheet open={bulkAccrualOpen} onOpenChange={setBulkAccrualOpen} />
      <BulkPaySheet open={bulkPayOpen} onOpenChange={setBulkPayOpen} />
    </div>
  );
}
