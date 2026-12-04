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
import { useSaveSalaryProfile } from "@/hooks/usePayroll";
import type { StaffPayrollRow } from "@/service/payroll/types";

interface SalaryProfileDialogProps {
  staff: StaffPayrollRow | null;
  onOpenChange: (open: boolean) => void;
}

export function SalaryProfileDialog({ staff, onOpenChange }: SalaryProfileDialogProps) {
  const [monthlySalary, setMonthlySalary] = useState("0");
  const [monthlyTds, setMonthlyTds] = useState("0");
  const [monthlyEmployeePf, setMonthlyEmployeePf] = useState("0");
  const [monthlyEmployeeSsf, setMonthlyEmployeeSsf] = useState("0");
  const [monthlyEmployerPf, setMonthlyEmployerPf] = useState("0");
  const [monthlyEmployerSsf, setMonthlyEmployerSsf] = useState("0");

  const saveProfile = useSaveSalaryProfile();

  useEffect(() => {
    if (!staff) return;
    setMonthlySalary(String(staff.profile?.monthlySalary ?? 0));
    setMonthlyTds(String(staff.profile?.monthlyTds ?? 0));
    setMonthlyEmployeePf(String(staff.profile?.monthlyEmployeePf ?? 0));
    setMonthlyEmployeeSsf(String(staff.profile?.monthlyEmployeeSsf ?? 0));
    setMonthlyEmployerPf(String(staff.profile?.monthlyEmployerPf ?? 0));
    setMonthlyEmployerSsf(String(staff.profile?.monthlyEmployerSsf ?? 0));
  }, [staff]);

  const handleSave = async () => {
    if (!staff) return;
    await saveProfile.mutateAsync({
      userId: staff.userId,
      data: {
        monthlySalary: Number(monthlySalary) || 0,
        monthlyTds: Number(monthlyTds) || 0,
        monthlyEmployeePf: Number(monthlyEmployeePf) || 0,
        monthlyEmployeeSsf: Number(monthlyEmployeeSsf) || 0,
        monthlyEmployerPf: Number(monthlyEmployerPf) || 0,
        monthlyEmployerSsf: Number(monthlyEmployerSsf) || 0,
      },
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={!!staff} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Set Salary — {staff?.fullname}</DialogTitle>
          <DialogDescription>
            These defaults pre-fill the monthly accrual. Each accrual run can still override them.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4 py-2">
          <div className="col-span-2 space-y-1.5">
            <Label>Monthly Salary (Gross)</Label>
            <Input type="number" min="0" value={monthlySalary} onChange={(e) => setMonthlySalary(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>TDS</Label>
            <Input type="number" min="0" value={monthlyTds} onChange={(e) => setMonthlyTds(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Employee PF</Label>
            <Input
              type="number"
              min="0"
              value={monthlyEmployeePf}
              onChange={(e) => setMonthlyEmployeePf(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Employee SSF</Label>
            <Input
              type="number"
              min="0"
              value={monthlyEmployeeSsf}
              onChange={(e) => setMonthlyEmployeeSsf(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Employer PF (contribution)</Label>
            <Input
              type="number"
              min="0"
              value={monthlyEmployerPf}
              onChange={(e) => setMonthlyEmployerPf(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Employer SSF (contribution)</Label>
            <Input
              type="number"
              min="0"
              value={monthlyEmployerSsf}
              onChange={(e) => setMonthlyEmployerSsf(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saveProfile.isPending}>
            {saveProfile.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
