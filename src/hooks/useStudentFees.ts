import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { studentPwaApi, type StudentFeeAccount } from "@/service/student-pwa/api";

/** Fee accounts change when a payment is posted; refetched on focus once stale. */
export const FEE_ACCOUNT_STALE_TIME = 60 * 1000;

/** The signed-in student's own fee account, optionally for a past admission. */
export function useStudentFees(admissionId?: string) {
  return useQuery<StudentFeeAccount>({
    queryKey: ["studentFees", admissionId ?? "current"],
    queryFn: () => studentPwaApi.getMyFees(admissionId),
    staleTime: FEE_ACCOUNT_STALE_TIME,
    refetchOnWindowFocus: true,
    placeholderData: keepPreviousData,
  });
}
