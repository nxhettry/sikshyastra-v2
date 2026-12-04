import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { usePermission } from "@/hooks/usePermission";
import {
  accountingApi,
  type CreditablePeriod,
  type CreditNote,
  type FeeRefund,
  type IssueCreditNoteInput,
  type OverdueInstallment,
  type RefundAdvanceInput,
  type StudentInstallments,
} from "@/service/accounting/api";

const installmentsKey = (studentId: string) => ["accounting", "installments", studentId] as const;
const creditNotesKey = (studentId: string) => ["accounting", "credit-notes", studentId] as const;
const refundsKey = (studentId: string) => ["accounting", "refunds", studentId] as const;

/** Rights matching the API's route guards for schedules, credit notes and refunds. */
export function useStudentFeeAccess() {
  const { has } = usePermission();
  return useMemo(
    () => ({
      canView: has("accounting:students:view"),
      canIssueCreditNotes: has("accounting:credit_notes:manage"),
      canRefund: has("accounting:refunds:manage"),
    }),
    [has],
  );
}

export function useStudentInstallments(studentId: string, enabled = true) {
  return useQuery({
    queryKey: installmentsKey(studentId),
    queryFn: (): Promise<StudentInstallments> => accountingApi.getStudentInstallments(studentId),
    enabled: enabled && Boolean(studentId),
    staleTime: 30_000,
  });
}

export function useOverdueInstallments(classId?: string, enabled = true) {
  return useQuery({
    queryKey: ["accounting", "installments", "overdue", classId ?? "all"],
    queryFn: (): Promise<OverdueInstallment[]> => accountingApi.listOverdueInstallments(classId),
    enabled,
    staleTime: 60_000,
  });
}

export function useCreditNotes(studentId: string, enabled = true) {
  return useQuery({
    queryKey: creditNotesKey(studentId),
    queryFn: (): Promise<CreditNote[]> => accountingApi.listCreditNotes(studentId),
    enabled: enabled && Boolean(studentId),
    staleTime: 60_000,
  });
}

export function useCreditablePeriods(studentId: string, enabled = true) {
  return useQuery({
    queryKey: ["accounting", "credit-notes", studentId, "creditable"],
    queryFn: (): Promise<CreditablePeriod[]> => accountingApi.listCreditablePeriods(studentId),
    enabled: enabled && Boolean(studentId),
    staleTime: 30_000,
  });
}

export function useRefunds(studentId: string, enabled = true) {
  return useQuery({
    queryKey: refundsKey(studentId),
    queryFn: (): Promise<FeeRefund[]> => accountingApi.listRefunds(studentId),
    enabled: enabled && Boolean(studentId),
    staleTime: 60_000,
  });
}

/** Credit notes and refunds move the ledger, balances, invoices and schedules. */
const useInvalidateAccounting = () => {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["accounting"] });
};

export function useIssueCreditNote(studentId: string) {
  const invalidate = useInvalidateAccounting();
  return useMutation({
    mutationFn: (data: IssueCreditNoteInput) => accountingApi.issueCreditNote(studentId, data),
    onSuccess: (note) => {
      invalidate();
      toast.success(`Credit note ${note.creditNoteNo} issued`);
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useRefundAdvance(studentId: string) {
  const invalidate = useInvalidateAccounting();
  return useMutation({
    mutationFn: (data: RefundAdvanceInput) => accountingApi.refundAdvance(studentId, data),
    onSuccess: (refund) => {
      invalidate();
      toast.success(`Refund ${refund.refundNo} recorded`);
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
