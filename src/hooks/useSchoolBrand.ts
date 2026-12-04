import { useQuery } from "@tanstack/react-query";
import { accountingApi } from "@/service/accounting/api";
import type { SchoolBrand } from "@/lib/printing/types";

const SCHOOL_BRAND_STALE_TIME = 10 * 60 * 1000;

/** Live tenant branding (name/logo/address/contact) for print templates — always the current school's own data. */
export function useSchoolBrand(enabled = true) {
  return useQuery<SchoolBrand>({
    queryKey: ["schoolBrand"],
    queryFn: async () => {
      const profile = await accountingApi.getSchoolProfile();
      return {
        schoolName: profile.schoolName,
        schoolNamePrefix: profile.schoolNamePrefix,
        logoUrl: profile.logoUrl,
        address: profile.address,
        city: profile.city,
        phone: profile.phone,
        email: profile.email,
        motto: profile.motto,
        registrationNo: profile.registrationNo,
        pan: profile.pan,
        receiptFooter: profile.receiptFooter,
        currency: profile.currency,
      };
    },
    staleTime: SCHOOL_BRAND_STALE_TIME,
    refetchOnWindowFocus: false,
    enabled,
  });
}
