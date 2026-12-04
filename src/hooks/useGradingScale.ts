"use client";

import { useQuery } from "@tanstack/react-query";
import { accountingApi } from "@/service/accounting/api";
import {
  GRADE_SCALE,
  type GradingBand,
} from "@/app/admin/_components/exam/constants";

/**
 * Returns the school's configured grading scale, or the legacy default if the
 * admin hasn't customised it. Cached for the session via React Query so
 * marks-entry grids and report cards share one fetch.
 */
export function useGradingScale(): {
  scale: readonly GradingBand[];
  isCustom: boolean;
  isLoading: boolean;
} {
  const { data, isLoading } = useQuery({
    queryKey: ["school-profile", "grading-scale"],
    queryFn: () => accountingApi.getSchoolProfile(),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const custom = (data as { gradingScale?: GradingBand[] } | undefined)
    ?.gradingScale;
  const hasCustom = Array.isArray(custom) && custom.length > 0;
  return {
    scale: hasCustom ? custom : GRADE_SCALE,
    isCustom: hasCustom,
    isLoading,
  };
}
