import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { accountingApi, type FeeSettings } from "@/service/accounting/api";

const FEE_SETTINGS_KEY = ["accounting", "fee-settings"] as const;

export function useFeeSettings() {
  return useQuery({
    queryKey: FEE_SETTINGS_KEY,
    queryFn: (): Promise<FeeSettings> => accountingApi.getFeeSettings(),
    staleTime: 10 * 60_000,
  });
}

export function useUpdateFeeSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<FeeSettings>) => accountingApi.updateFeeSettings(data),
    onSuccess: (saved) => {
      qc.setQueryData(FEE_SETTINGS_KEY, saved);
      // Pay-by dates of upcoming installments follow the new setting.
      qc.invalidateQueries({ queryKey: ["accounting", "installments"] });
      toast.success("Fee settings saved");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
