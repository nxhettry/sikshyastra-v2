import * as XLSX from "xlsx";
import type { BalanceRosterRow } from "@/service/accounting/api";

/** Read-only export of a class's outstanding balances. */
export const downloadOutstandingBalances = (rows: BalanceRosterRow[], fileLabel: string) => {
  const headers = ["S.N.", "Student", "Admission No", "Class", "Section", "Opening Balance", "Total Outstanding"];
  const dataRows = rows.map((r, i) => [
    i + 1,
    r.fullname,
    r.admissionNo,
    r.className ?? "",
    r.sectionName ?? "",
    r.openingBalance,
    r.totalOutstanding,
  ]);
  const totals = [
    "",
    "Total",
    "",
    "",
    "",
    rows.reduce((s, r) => s + r.openingBalance, 0),
    rows.reduce((s, r) => s + r.totalOutstanding, 0),
  ];

  const sheet = XLSX.utils.aoa_to_sheet([headers, ...dataRows, totals]);
  sheet["!cols"] = [{ wch: 6 }, { wch: 30 }, { wch: 18 }, { wch: 14 }, { wch: 12 }, { wch: 16 }, { wch: 18 }];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Outstanding Balances");
  const safeLabel = fileLabel.replace(/[^\w-]+/g, "-").replace(/^-+|-+$/g, "") || "class";
  XLSX.writeFile(workbook, `outstanding-balances-${safeLabel}.xlsx`);
};
