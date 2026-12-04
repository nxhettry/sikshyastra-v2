"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PaymentAccountSelect } from "./PaymentAccountSelect";
import { usePaySalary } from "@/hooks/usePayroll";
import type { StaffPayrollRow } from "@/service/payroll/types";

interface PaySalaryDialogProps {
  staff: StaffPayrollRow | null;
  onOpenChange: (open: boolean) => void;
}

export function PaySalaryDialog({ staff, onOpenChange }: PaySalaryDialogProps) {
  const [amount, setAmount] = useState("0");
  const [paymentAccountId, setPaymentAccountId] = useState("");
  const [allowOverpay, setAllowOverpay] = useState(false);

  const paySalary = usePaySalary();

  useEffect(() => {
    if (!staff) return;
    setAmount(String(Math.max(staff.salaryPayable, 0)));
    setAllowOverpay(false);
  }, [staff]);

  const overpayAmount = staff ? Number(amount) - staff.salaryPayable : 0;

  const handleSubmit = async () => {
    if (!staff || !paymentAccountId) return;
    await paySalary.mutateAsync({
      userId: staff.userId,
      amount: Number(amount) || 0,
      paymentAccountId,
      allowOverpay,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={!!staff} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Pay Salary — {staff?.fullname}</DialogTitle>
          <DialogDescription>
            Outstanding salary payable: <span className="font-semibold">{staff?.salaryPayable.toFixed(2)}</span>
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Amount</Label>
            <Input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Pay From</Label>
            <PaymentAccountSelect value={paymentAccountId} onChange={setPaymentAccountId} />
          </div>
          {overpayAmount > 0.01 && (
            <div className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm dark:border-amber-800 dark:bg-amber-950">
              <Checkbox
                id="allow-overpay"
                checked={allowOverpay}
                onCheckedChange={(checked) => setAllowOverpay(checked === true)}
              />
              <label htmlFor="allow-overpay" className="cursor-pointer">
                This exceeds the outstanding payable by {overpayAmount.toFixed(2)}. Record the excess
                as a salary advance.
              </label>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={
              paySalary.isPending ||
              !paymentAccountId ||
              Number(amount) <= 0 ||
              (overpayAmount > 0.01 && !allowOverpay)
            }
          >
            {paySalary.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Pay Salary
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
