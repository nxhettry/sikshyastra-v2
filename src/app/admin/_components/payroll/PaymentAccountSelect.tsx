"use client";

import { useMemo } from "react";
import { useAccounts } from "@/hooks/general-ledger/use-general-ledger";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface PaymentAccountSelectProps {
  value: string;
  onChange: (accountId: string) => void;
  placeholder?: string;
}

// Cash/Bank picker shared by every payroll action that moves money
// (pay salary, give/repay advance or loan). Filters the chart of accounts
// client-side since useAccounts only takes one subType at a time.
export function PaymentAccountSelect({ value, onChange, placeholder }: PaymentAccountSelectProps) {
  const { data: accounts, isLoading } = useAccounts({ activeOnly: true });

  const paymentAccounts = useMemo(
    () => (accounts ?? []).filter((a) => a.subType === "CASH" || a.subType === "BANK"),
    [accounts],
  );

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger>
        <SelectValue placeholder={isLoading ? "Loading accounts…" : placeholder ?? "Select account"} />
      </SelectTrigger>
      <SelectContent>
        {paymentAccounts.map((account) => (
          <SelectItem key={account.id} value={account.id}>
            {account.code} — {account.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
