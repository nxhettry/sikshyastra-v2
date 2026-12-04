"use client";

import { use, useState } from "react";
import Link from "next/link";
import { ChevronRight, Loader2, RefreshCw, Users } from "lucide-react";
import { AdminLayout } from "../../../AdminLayout";
import { Button } from "@/components/ui/button";
import { DualDateInput } from "@/components/DualDateInput";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { usePartyBalances } from "@/hooks/general-ledger/use-general-ledger";
import {
  PARTY_TYPES,
  type PartyType,
} from "@/service/general-ledger/types";

const fmt = (n: number) =>
  n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const TITLE: Record<PartyType, string> = {
  STUDENT: "Student Receivables",
  VENDOR: "Vendor Payables",
  STAFF: "Staff Accounts",
  OTHER: "Other Parties",
};

const isValidPartyType = (v: string): v is PartyType =>
  (PARTY_TYPES as readonly string[]).includes(v);

export default function PartyBalancesPage({
  params,
}: {
  params: Promise<{ partyType: string }>;
}) {
  const { partyType: rawType } = use(params);
  const partyType = isValidPartyType(rawType) ? rawType : null;

  const [asOf, setAsOf] = useState("");
  const [nonZeroOnly, setNonZeroOnly] = useState(true);

  const { data, isLoading, isFetching, refetch } = usePartyBalances(
    partyType ?? undefined,
    {
      asOfDate: asOf || undefined,
      nonZeroOnly,
    },
  );

  if (!partyType) {
    return (
      <AdminLayout activeView="school_accounting" defaultCollapsed>
        <Card>
          <CardContent className="p-12 text-center text-gray-500">
            Unknown party type "{rawType}". Use STUDENT, VENDOR, STAFF, or OTHER.
          </CardContent>
        </Card>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout activeView="school_accounting" defaultCollapsed>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              {TITLE[partyType]}
            </h1>
            <p className="text-muted-foreground">
              Outstanding balance per {partyType.toLowerCase()}, aggregated across
              all GL accounts they touch.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Filters</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-end gap-3">
            <div>
              <Label className="mb-1 block text-xs text-gray-500">
                As of date
              </Label>
              <DualDateInput value={asOf} onChange={setAsOf} allowClear={false} />
            </div>
            <label className="mb-1 flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                checked={nonZeroOnly}
                onChange={(e) => setNonZeroOnly(e.target.checked)}
                className="h-4 w-4"
              />
              Hide zero-balance parties
            </label>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center p-12 text-gray-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Loading balances...
              </div>
            ) : !data || data.parties.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 p-12 text-center text-gray-500">
                <Users className="h-10 w-10 text-gray-300" />
                <p className="font-medium">No balances to show</p>
                <p className="text-sm">
                  Once you post entries with a {partyType.toLowerCase()} party
                  tag, they'll appear here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60">
                    <tr>
                      <th className="px-3 py-2 font-medium">Party</th>
                      <th className="px-3 py-2 font-medium">Accounts</th>
                      <th className="px-3 py-2 text-right font-medium">
                        Total Debit
                      </th>
                      <th className="px-3 py-2 text-right font-medium">
                        Total Credit
                      </th>
                      <th className="px-3 py-2 text-right font-medium">
                        Balance
                      </th>
                      <th className="px-3 py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.parties.map((p) => (
                      <tr
                        key={p.partyId}
                        className="border-b border-gray-100 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50"
                      >
                        <td className="px-3 py-2">
                          <div className="font-medium">
                            {p.partyLabel || p.partyId}
                          </div>
                          {p.partyLabel && (
                            <div className="font-mono text-xs text-gray-500">
                              {p.partyId}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex flex-wrap gap-1">
                            {p.accounts.map((a) => (
                              <Badge
                                key={a.accountId}
                                variant="secondary"
                                className="text-[10px]"
                              >
                                {a.accountCode} — {a.accountName}
                              </Badge>
                            ))}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {fmt(p.totalDebit)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {fmt(p.totalCredit)}
                        </td>
                        <td
                          className={`px-3 py-2 text-right font-medium tabular-nums ${
                            p.balance > 0
                              ? "text-blue-700 dark:text-blue-400"
                              : p.balance < 0
                                ? "text-red-700 dark:text-red-400"
                                : ""
                          }`}
                        >
                          {fmt(Math.abs(p.balance))}{" "}
                          <span className="text-xs text-gray-400">
                            {p.balance > 0 ? "DR" : p.balance < 0 ? "CR" : ""}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right">
                          <Link
                            href={`/admin/accounting/parties/${partyType}/${encodeURIComponent(p.partyId)}`}
                            className="inline-flex items-center text-xs text-blue-600 hover:underline"
                          >
                            Ledger
                            <ChevronRight className="ml-0.5 h-3 w-3" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t bg-gray-50 font-semibold dark:bg-gray-800/60">
                      <td className="px-3 py-2" colSpan={2}>
                        Totals
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {fmt(data.totalDebit)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {fmt(data.totalCredit)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {fmt(Math.abs(data.netBalance))}{" "}
                        <span className="text-xs text-gray-400">
                          {data.netBalance > 0
                            ? "DR"
                            : data.netBalance < 0
                              ? "CR"
                              : ""}
                        </span>
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
