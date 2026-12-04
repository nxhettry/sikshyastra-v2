import { useQuery } from "@tanstack/react-query";
import { accountingApi } from "@/service/accounting/api";
import type { BalanceAdjustmentScope } from "@/service/accounting/api";

/** Opening and current outstanding balance of every student in a class scope. */
export const useOutstandingBalances = (scope: BalanceAdjustmentScope | null) =>
  useQuery({
    queryKey: [
      "accounting",
      "balance-roster",
      scope?.classId ?? "",
      scope?.sectionId ?? "",
      scope?.batchId ?? "",
      scope?.academicYear ?? "",
    ],
    enabled: scope !== null,
    staleTime: 30_000,
    queryFn: () => accountingApi.previewBalanceAdjustmentScope(scope!),
  });
