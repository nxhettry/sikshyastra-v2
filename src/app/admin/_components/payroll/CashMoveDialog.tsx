"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PaymentAccountSelect } from "./PaymentAccountSelect";
import {
  useGiveAdvance,
  useGiveLoan,
  useRecordBonus,
  useRecoverAdvance,
  useRepayLoan,
} from "@/hooks/usePayroll";
import type { StaffPayrollRow } from "@/service/payroll/types";

export type CashMoveKind = "bonus" | "advance" | "recoverAdvance" | "loan" | "repayLoan";

interface CashMoveDialogProps {
  staff: StaffPayrollRow | null;
  kind: CashMoveKind | null;
  onOpenChange: (open: boolean) => void;
}

const TITLES: Record<CashMoveKind, string> = {
  bonus: "Record Bonus",
  advance: "Give Advance",
  recoverAdvance: "Recover Advance from Salary",
  loan: "Give Loan",
  repayLoan: "Repay Loan",
};

const NEEDS_ACCOUNT: Record<CashMoveKind, boolean> = {
  bonus: false,
  advance: true,
  recoverAdvance: false,
  loan: true,
  repayLoan: true,
};

const describeCap = (staff: StaffPayrollRow, kind: CashMoveKind): string | null => {
  if (kind === "recoverAdvance") return `Outstanding advance: ${staff.advanceOutstanding.toFixed(2)}`;
  if (kind === "repayLoan") return `Outstanding loan: ${staff.loanOutstanding.toFixed(2)}`;
  return null;
};

export function CashMoveDialog({ staff, kind, onOpenChange }: CashMoveDialogProps) {
  const [amount, setAmount] = useState("0");
  const [paymentAccountId, setPaymentAccountId] = useState("");

  const recordBonus = useRecordBonus();
  const giveAdvance = useGiveAdvance();
  const recoverAdvance = useRecoverAdvance();
  const giveLoan = useGiveLoan();
  const repayLoan = useRepayLoan();

  useEffect(() => {
    setAmount("0");
    setPaymentAccountId("");
  }, [staff, kind]);

  if (!staff || !kind) {
    return <Dialog open={false} onOpenChange={onOpenChange} />;
  }

  const needsAccount = NEEDS_ACCOUNT[kind];
  const isPending =
    recordBonus.isPending ||
    giveAdvance.isPending ||
    recoverAdvance.isPending ||
    giveLoan.isPending ||
    repayLoan.isPending;

  const handleSubmit = async () => {
    const value = Number(amount) || 0;
    if (value <= 0) return;
    if (needsAccount && !paymentAccountId) return;

    if (kind === "bonus") {
      await recordBonus.mutateAsync({ userId: staff.userId, amount: value });
    } else if (kind === "advance") {
      await giveAdvance.mutateAsync({ userId: staff.userId, amount: value, paymentAccountId });
    } else if (kind === "recoverAdvance") {
      await recoverAdvance.mutateAsync({ userId: staff.userId, amount: value });
    } else if (kind === "loan") {
      await giveLoan.mutateAsync({ userId: staff.userId, amount: value, paymentAccountId });
    } else if (kind === "repayLoan") {
      await repayLoan.mutateAsync({ userId: staff.userId, amount: value, paymentAccountId });
    }
    onOpenChange(false);
  };

  const capNote = describeCap(staff, kind);

  return (
    <Dialog open={!!staff && !!kind} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {TITLES[kind]} — {staff.fullname}
          </DialogTitle>
          {capNote && <DialogDescription>{capNote}</DialogDescription>}
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Amount</Label>
            <Input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          {needsAccount && (
            <div className="space-y-1.5">
              <Label>{kind === "advance" || kind === "loan" ? "Pay From" : "Received Into"}</Label>
              <PaymentAccountSelect value={paymentAccountId} onChange={setPaymentAccountId} />
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isPending || Number(amount) <= 0 || (needsAccount && !paymentAccountId)}
          >
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {TITLES[kind]}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
