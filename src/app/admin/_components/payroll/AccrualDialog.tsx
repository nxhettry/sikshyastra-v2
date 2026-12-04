"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { currentBsYear } from "@/app/admin/accounting/lib/bs-format";
import { toBsFromAd } from "@/lib/calendar-date";
import { BsMonthYearPicker } from "./BsMonthYearPicker";
import { useRunAccrual } from "@/hooks/usePayroll";
import type { StaffPayrollRow } from "@/service/payroll/types";

interface AccrualDialogProps {
  staff: StaffPayrollRow | null;
  onOpenChange: (open: boolean) => void;
}

export function AccrualDialog({ staff, onOpenChange }: AccrualDialogProps) {
  const [bsYear, setBsYear] = useState(currentBsYear());
  const [bsMonth, setBsMonth] = useState(() => (toBsFromAd(new Date())?.month ?? 0) + 1);
  const [grossSalary, setGrossSalary] = useState("0");
  const [tds, setTds] = useState("0");
  const [employeePf, setEmployeePf] = useState("0");
  const [employeeSsf, setEmployeeSsf] = useState("0");
  const [employerPf, setEmployerPf] = useState("0");
  const [employerSsf, setEmployerSsf] = useState("0");

  const runAccrual = useRunAccrual();

  useEffect(() => {
    if (!staff) return;
    setGrossSalary(String(staff.profile?.monthlySalary ?? staff.monthlySalary ?? 0));
    setTds(String(staff.profile?.monthlyTds ?? 0));
    setEmployeePf(String(staff.profile?.monthlyEmployeePf ?? 0));
    setEmployeeSsf(String(staff.profile?.monthlyEmployeeSsf ?? 0));
    setEmployerPf(String(staff.profile?.monthlyEmployerPf ?? 0));
    setEmployerSsf(String(staff.profile?.monthlyEmployerSsf ?? 0));
  }, [staff]);

  const net =
    (Number(grossSalary) || 0) -
    (Number(tds) || 0) -
    (Number(employeePf) || 0) -
    (Number(employeeSsf) || 0);

  const handleSubmit = async () => {
    if (!staff) return;
    await runAccrual.mutateAsync({
      userId: staff.userId,
      bsYear,
      bsMonth,
      grossSalary: Number(grossSalary) || 0,
      tds: Number(tds) || 0,
      employeePf: Number(employeePf) || 0,
      employeeSsf: Number(employeeSsf) || 0,
      employerPf: Number(employerPf) || 0,
      employerSsf: Number(employerSsf) || 0,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={!!staff} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Run Salary Accrual — {staff?.fullname}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>BS Month</Label>
            <BsMonthYearPicker
              bsYear={bsYear}
              bsMonth={bsMonth}
              onChange={(v) => {
                setBsYear(v.bsYear);
                setBsMonth(v.bsMonth);
              }}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-1.5">
              <Label>Gross Salary</Label>
              <Input type="number" min="0" value={grossSalary} onChange={(e) => setGrossSalary(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>TDS</Label>
              <Input type="number" min="0" value={tds} onChange={(e) => setTds(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Employee PF</Label>
              <Input type="number" min="0" value={employeePf} onChange={(e) => setEmployeePf(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Employee SSF</Label>
              <Input type="number" min="0" value={employeeSsf} onChange={(e) => setEmployeeSsf(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Employer PF</Label>
              <Input type="number" min="0" value={employerPf} onChange={(e) => setEmployerPf(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Employer SSF</Label>
              <Input type="number" min="0" value={employerSsf} onChange={(e) => setEmployerSsf(e.target.value)} />
            </div>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Net pay credited to Salary Payable: <span className="font-semibold">{net.toFixed(2)}</span>
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={runAccrual.isPending || net < 0}>
            {runAccrual.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Run Accrual
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
