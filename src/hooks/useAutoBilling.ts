import { useFeatures } from "@/hooks/useFeatures";

/** Platform toggle for fee rules, course sessions and the automatic fee run. */
export const AUTO_BILLING_FEATURE = "fee_auto_billing";

/** False when the school posts fees through Bulk Charges only. */
export const useAutoBilling = () => useFeatures().has(AUTO_BILLING_FEATURE);
