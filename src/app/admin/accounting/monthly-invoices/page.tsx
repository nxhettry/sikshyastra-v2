import { redirect } from "next/navigation";

export default function MonthlyInvoicesRedirect() {
  redirect("/admin/accounting?tab=invoices");
}
