/** A cycle invoice shows its range ("Apr–Jun 2026"); a monthly one uses `formatMonth`. */
export const invoicePeriodText = (
  invoice: { billingMonth: string; periodLabel?: string },
  formatMonth: (month: string) => string,
) => (invoice.periodLabel?.includes("–") ? invoice.periodLabel : formatMonth(invoice.billingMonth));
