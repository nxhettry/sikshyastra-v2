import { useQuery } from "@tanstack/react-query";
import { accountingApi } from "@/service/accounting/api";

/** The school's letterhead details (name, logo, address) used by printed/exported documents. */
export const useSchoolProfile = () =>
  useQuery({
    queryKey: ["school-profile"],
    queryFn: () => accountingApi.getSchoolProfile(),
    staleTime: 300_000,
    refetchOnWindowFocus: false,
  });
