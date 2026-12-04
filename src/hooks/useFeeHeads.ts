import { useCallback, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { accountingApi, type FeeHead } from "@/service/accounting/api";

const FEE_HEADS_KEY = ["accounting", "fee-heads"] as const;

/** The school's fee head catalog (all heads, active and inactive). */
export function useFeeHeads() {
  return useQuery({
    queryKey: FEE_HEADS_KEY,
    queryFn: (): Promise<FeeHead[]> => accountingApi.listFeeHeads(),
    staleTime: 10 * 60_000,
  });
}

/**
 * Select options from the catalog: active heads, plus `keep` keys still in use
 * on a record even if deactivated, and a label lookup for any key.
 */
export function useFeeHeadOptions(keep: readonly string[] = []) {
  const { data: heads = [], isLoading } = useFeeHeads();
  const keepKey = keep.join("|");

  const options = useMemo(() => {
    const kept = new Set(keepKey ? keepKey.split("|") : []);
    return heads
      .filter((h) => h.isActive || kept.has(h.key))
      .map((h) => ({ key: h.key, label: h.label, isActive: h.isActive }));
  }, [heads, keepKey]);

  const labels = useMemo(() => new Map(heads.map((h) => [h.key, h.label])), [heads]);
  const labelOf = useCallback((key: string) => labels.get(key) ?? key, [labels]);

  return { options, labelOf, isLoading };
}

export function useCreateFeeHead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { label: string }) => accountingApi.createFeeHead(data),
    onSuccess: (head) => {
      qc.invalidateQueries({ queryKey: FEE_HEADS_KEY });
      toast.success(`"${head.label}" added`);
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useUpdateFeeHead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string; label?: string; isActive?: boolean }) =>
      accountingApi.updateFeeHead(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: FEE_HEADS_KEY });
      toast.success("Fee head updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
