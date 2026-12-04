import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  accountingApi,
  DepositDharautiInput,
  ForfeitDharautiInput,
  RefundDharautiInput,
  SettleDharautiInput,
} from "@/service/accounting/api";

/** A student's dharauti balance + full transaction history. */
export function useDharautiSummary(studentUserId: string | null) {
  return useQuery({
    queryKey: ["dharauti", "summary", studentUserId],
    queryFn: () => accountingApi.getDharautiSummary(studentUserId as string),
    enabled: Boolean(studentUserId),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });
}

/** Every student with a non-zero dharauti balance, grouped by current class/section/batch. */
export function useDharautiReport(filters?: {
  classId?: string;
  sectionId?: string;
  batchId?: string;
}) {
  return useQuery({
    queryKey: ["dharauti", "report", filters ?? {}],
    queryFn: () => accountingApi.getDharautiReport(filters),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });
}

// Deposit history is also part of student/guardian fee account responses.
function useInvalidateDharauti() {
  const queryClient = useQueryClient();
  return () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ["dharauti"] }),
    queryClient.invalidateQueries({ queryKey: ["studentFees"] }),
    queryClient.invalidateQueries({ queryKey: ["childAccount"] }),
    queryClient.invalidateQueries({ queryKey: ["accounting"] }),
  ]);
}

export function useDepositDharauti() {
  const invalidate = useInvalidateDharauti();
  return useMutation({
    mutationFn: (data: DepositDharautiInput) => accountingApi.depositDharauti(data),
    onSuccess: invalidate,
  });
}

export function useSettleDharauti() {
  const invalidate = useInvalidateDharauti();
  return useMutation({
    mutationFn: (data: SettleDharautiInput) => accountingApi.settleDharauti(data),
    onSuccess: invalidate,
  });
}

export function useForfeitDharauti() {
  const invalidate = useInvalidateDharauti();
  return useMutation({
    mutationFn: (data: ForfeitDharautiInput) => accountingApi.forfeitDharauti(data),
    onSuccess: invalidate,
  });
}

export function useRefundDharauti() {
  const invalidate = useInvalidateDharauti();
  return useMutation({
    mutationFn: (data: RefundDharautiInput) => accountingApi.refundDharauti(data),
    onSuccess: invalidate,
  });
}

export function useVoidDharautiTransaction() {
  const invalidate = useInvalidateDharauti();
  return useMutation({
    mutationFn: ({ transactionId, reason }: { transactionId: string; reason?: string }) =>
      accountingApi.voidDharautiTransaction(transactionId, reason),
    onSuccess: invalidate,
  });
}
