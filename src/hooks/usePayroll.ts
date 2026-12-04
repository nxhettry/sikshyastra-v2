import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { payrollApi } from "@/service/payroll/api";
import { generalLedgerApi } from "@/service/general-ledger/api";
import type {
  BonusInput,
  BulkAccrualInput,
  BulkPayInput,
  CashMoveInput,
  PaySalaryInput,
  RecoverAdvanceInput,
  RunAccrualInput,
  SalaryProfileInput,
} from "@/service/payroll/types";

const invalidatePayroll = (queryClient: ReturnType<typeof useQueryClient>, userId?: string) => {
  queryClient.invalidateQueries({ queryKey: ["payroll", "list"] });
  queryClient.invalidateQueries({ queryKey: ["payroll", "accrual-board"] });
  if (userId) {
    queryClient.invalidateQueries({ queryKey: ["payroll", "detail", userId] });
    queryClient.invalidateQueries({ queryKey: ["payroll", "periods", userId] });
    queryClient.invalidateQueries({ queryKey: ["payroll", "ledger", userId] });
  } else {
    queryClient.invalidateQueries({ queryKey: ["payroll", "detail"] });
    queryClient.invalidateQueries({ queryKey: ["payroll", "periods"] });
    queryClient.invalidateQueries({ queryKey: ["payroll", "ledger"] });
  }
};

export const useStaffPayrollList = () => {
  return useQuery({
    queryKey: ["payroll", "list"],
    queryFn: () => payrollApi.list(),
    staleTime: 60 * 1000,
  });
};

export const useStaffPayrollDetail = (userId: string | undefined) => {
  return useQuery({
    queryKey: ["payroll", "detail", userId],
    queryFn: () => payrollApi.getDetail(userId as string),
    enabled: !!userId,
    staleTime: 60 * 1000,
  });
};

export const useAccrualBoard = (bsYear: number, bsMonth: number, enabled = true) => {
  return useQuery({
    queryKey: ["payroll", "accrual-board", bsYear, bsMonth],
    queryFn: () => payrollApi.getAccrualBoard(bsYear, bsMonth),
    enabled,
    staleTime: 30 * 1000,
  });
};

export const usePayrollPeriods = (userId: string | undefined) => {
  return useQuery({
    queryKey: ["payroll", "periods", userId],
    queryFn: () => payrollApi.listPeriods(userId as string),
    enabled: !!userId,
    staleTime: 60 * 1000,
  });
};

export const useStaffLedger = (
  userId: string | undefined,
  filters?: { fromDate?: string; toDate?: string },
) => {
  return useQuery({
    queryKey: ["payroll", "ledger", userId, filters],
    queryFn: () => payrollApi.getLedger(userId as string, filters),
    enabled: !!userId,
    staleTime: 30 * 1000,
  });
};

// Self-service (PWA): the signed-in staff member's own salary data.
export const useMyPayroll = (enabled = true) => {
  return useQuery({
    queryKey: ["payroll", "me"],
    queryFn: () => payrollApi.getMine(),
    enabled,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: true,
  });
};

export const useMyStaffLedger = (enabled = true) => {
  return useQuery({
    queryKey: ["payroll", "me", "ledger"],
    queryFn: () => payrollApi.getMyLedger(),
    enabled,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: true,
  });
};

export const useSaveSalaryProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, data }: { userId: string; data: SalaryProfileInput }) =>
      payrollApi.saveProfile(userId, data),
    onSuccess: (_result, variables) => {
      invalidatePayroll(queryClient, variables.userId);
      toast.success("Salary profile saved");
    },
    onError: (error: Error) => toast.error(error.message || "Failed to save salary profile"),
  });
};

export const useRunAccrual = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: RunAccrualInput) => payrollApi.runAccrual(data),
    onSuccess: (_result, variables) => {
      invalidatePayroll(queryClient, variables.userId);
      toast.success("Salary accrued");
    },
    onError: (error: Error) => toast.error(error.message || "Failed to accrue salary"),
  });
};

export const useBulkAccrual = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: BulkAccrualInput) => payrollApi.bulkAccrual(data),
    onSuccess: (result) => {
      invalidatePayroll(queryClient);
      toast.success(
        `Accrued ${result.succeeded.length} staff member${result.succeeded.length === 1 ? "" : "s"}` +
          (result.skipped.length ? `, skipped ${result.skipped.length}` : ""),
      );
    },
    onError: (error: Error) => toast.error(error.message || "Failed to run bulk accrual"),
  });
};

export const useReverseAccrual = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ periodId }: { periodId: string; userId: string }) =>
      payrollApi.reverseAccrual(periodId),
    onSuccess: (_result, variables) => {
      invalidatePayroll(queryClient, variables.userId);
      toast.success("Accrual reversed");
    },
    onError: (error: Error) => toast.error(error.message || "Failed to reverse accrual"),
  });
};

export const usePaySalary = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: PaySalaryInput) => payrollApi.paySalary(data),
    onSuccess: (_result, variables) => {
      invalidatePayroll(queryClient, variables.userId);
      toast.success("Salary paid");
    },
    onError: (error: Error) => toast.error(error.message || "Failed to pay salary"),
  });
};

export const useBulkPay = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: BulkPayInput) => payrollApi.bulkPay(data),
    onSuccess: (result) => {
      invalidatePayroll(queryClient);
      toast.success(
        `Paid ${result.succeeded.length} staff member${result.succeeded.length === 1 ? "" : "s"}` +
          (result.skipped.length ? `, skipped ${result.skipped.length}` : ""),
      );
    },
    onError: (error: Error) => toast.error(error.message || "Failed to run bulk payment"),
  });
};

export const useRecordBonus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: BonusInput) => payrollApi.recordBonus(data),
    onSuccess: (_result, variables) => {
      invalidatePayroll(queryClient, variables.userId);
      toast.success("Bonus recorded");
    },
    onError: (error: Error) => toast.error(error.message || "Failed to record bonus"),
  });
};

export const useGiveAdvance = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CashMoveInput) => payrollApi.giveAdvance(data),
    onSuccess: (_result, variables) => {
      invalidatePayroll(queryClient, variables.userId);
      toast.success("Advance recorded");
    },
    onError: (error: Error) => toast.error(error.message || "Failed to record advance"),
  });
};

export const useRecoverAdvance = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: RecoverAdvanceInput) => payrollApi.recoverAdvance(data),
    onSuccess: (_result, variables) => {
      invalidatePayroll(queryClient, variables.userId);
      toast.success("Advance recovered");
    },
    onError: (error: Error) => toast.error(error.message || "Failed to recover advance"),
  });
};

export const useGiveLoan = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CashMoveInput) => payrollApi.giveLoan(data),
    onSuccess: (_result, variables) => {
      invalidatePayroll(queryClient, variables.userId);
      toast.success("Loan recorded");
    },
    onError: (error: Error) => toast.error(error.message || "Failed to record loan"),
  });
};

export const useRepayLoan = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CashMoveInput) => payrollApi.repayLoan(data),
    onSuccess: (_result, variables) => {
      invalidatePayroll(queryClient, variables.userId);
      toast.success("Loan repayment recorded");
    },
    onError: (error: Error) => toast.error(error.message || "Failed to record loan repayment"),
  });
};

export const useReverseJournal = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ journalEntryId }: { journalEntryId: string; userId: string }) =>
      generalLedgerApi.reverseJournal(journalEntryId),
    onSuccess: (_result, variables) => {
      invalidatePayroll(queryClient, variables.userId);
      toast.success("Entry reversed");
    },
    onError: (error: Error) => toast.error(error.message || "Failed to reverse entry"),
  });
};
