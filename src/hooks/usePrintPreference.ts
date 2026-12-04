import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { printPreferenceApi, type PrintPreference, type PrintPreferenceInput } from "@/service/print-preference/api";
import type { PrintKind } from "@/lib/printing/types";

const PRINT_PREFERENCE_STALE_TIME = 10 * 60 * 1000;

const printPreferenceQueryKey = (docKind: PrintKind) => ["printPreference", docKind];

/** Loaded once when the print-preview dialog opens; never refetched mid-session on a one-off template swap. */
export function usePrintPreference(docKind: PrintKind, enabled = true) {
  return useQuery<PrintPreference>({
    queryKey: printPreferenceQueryKey(docKind),
    queryFn: () => printPreferenceApi.get(docKind),
    staleTime: PRINT_PREFERENCE_STALE_TIME,
    refetchOnWindowFocus: false,
    retry: false,
    enabled,
  });
}

export function useSetPrintPreference(docKind: PrintKind) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: PrintPreferenceInput) =>
      printPreferenceApi.set(docKind, data),
    onSuccess: (preference) => {
      queryClient.setQueryData(printPreferenceQueryKey(docKind), preference);
    },
  });
}
