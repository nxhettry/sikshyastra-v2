"use client";

import { useCallback, useMemo, useState } from "react";
import { Download, Loader2, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { YearSelect } from "@/components/YearSelect";
import { useOutstandingBalances } from "@/hooks/useOutstandingBalances";
import { downloadOutstandingBalances } from "@/lib/student-bulk/outstanding-balances-workbook";
import type { BalanceAdjustmentScope } from "@/service/accounting/api";

const fmt = (n: number) => `Rs ${Math.round(n).toLocaleString("en-IN")}`;

/** Read-only outstanding balances of a class, with an Excel download. */
export function BulkOutstandingBalances() {
  const [scope, setScope] = useState<BalanceAdjustmentScope | null>(null);
  const { data, isFetching } = useOutstandingBalances(scope);
  const rows = useMemo(() => data?.rows ?? [], [data]);

  const totals = useMemo(
    () => ({
      opening: rows.reduce((s, r) => s + r.openingBalance, 0),
      outstanding: rows.reduce((s, r) => s + r.totalOutstanding, 0),
    }),
    [rows],
  );

  const handleDownload = useCallback(() => {
    if (rows.length === 0) return;
    const first = rows[0];
    downloadOutstandingBalances(rows, [first.className, scope?.sectionId ? first.sectionName : null].filter(Boolean).join("-"));
  }, [rows, scope]);

  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-sm">
      <div className="px-4 py-3 border-b border-gray-100 flex flex-wrap items-end gap-3">
        <div className="space-y-1.5 min-w-[240px]">
          <Label className="text-xs font-medium text-gray-700">Class</Label>
          <YearSelect
            value={scope?.sectionId || scope?.classId || ""}
            onChange={(option) =>
              setScope(
                option?.classId
                  ? { classId: option.classId, sectionId: option.sectionId || undefined }
                  : null,
              )
            }
            size="sm"
            includeWholeClass
            placeholder="Select class & section"
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleDownload}
          disabled={rows.length === 0 || isFetching}
          className="gap-2 ml-auto"
        >
          <Download className="w-3.5 h-3.5" /> Download Excel
        </Button>
      </div>

      <div className="p-4">
        {!scope ? (
          <p className="text-center text-sm text-gray-400 py-8 flex items-center justify-center gap-2">
            <Users className="w-4 h-4" /> Select a class to see its outstanding balances
          </p>
        ) : isFetching ? (
          <p className="text-center text-sm text-gray-400 py-8 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading…
          </p>
        ) : rows.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-8">No active admissions in this class.</p>
        ) : (
          <div className="max-h-[60vh] overflow-auto rounded-lg border border-gray-100">
            <table className="w-full border-collapse text-sm">
              <thead className="sticky top-0 bg-gray-50 text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-3 py-2">Student</th>
                  <th className="px-3 py-2">Admission No</th>
                  <th className="px-3 py-2 text-right">Opening Balance</th>
                  <th className="px-3 py-2 text-right">Total Outstanding</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.admissionId} className="border-t border-gray-50">
                    <td className="px-3 py-2 text-gray-800">{r.fullname}</td>
                    <td className="px-3 py-2 text-gray-500">{r.admissionNo}</td>
                    <td className="px-3 py-2 text-right font-mono text-gray-600">{fmt(r.openingBalance)}</td>
                    <td
                      className={`px-3 py-2 text-right font-mono ${r.totalOutstanding < 0 ? "text-emerald-600" : "text-gray-800"}`}
                    >
                      {r.totalOutstanding < 0 ? `${fmt(-r.totalOutstanding)} advance` : fmt(r.totalOutstanding)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="sticky bottom-0 bg-gray-50 text-xs font-semibold text-gray-700">
                <tr className="border-t border-gray-200">
                  <td className="px-3 py-2" colSpan={2}>
                    {rows.length} student{rows.length === 1 ? "" : "s"}
                  </td>
                  <td className="px-3 py-2 text-right font-mono">{fmt(totals.opening)}</td>
                  <td className="px-3 py-2 text-right font-mono">{fmt(totals.outstanding)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
