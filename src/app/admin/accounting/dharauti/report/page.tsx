"use client";

import Link from "next/link";
import { ArrowLeft, Loader2, RefreshCw } from "lucide-react";
import { AdminLayout } from "../../../AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDharautiReport } from "@/hooks/useDharauti";

function fmt(n: number) {
  return n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function DharautiReportPage() {
  const { data, isLoading, isFetching, refetch } = useDharautiReport();
  const groups = data?.groups ?? [];

  return (
    <AdminLayout activeView="school_accounting" defaultCollapsed>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Link
              href="/admin/accounting/dharauti"
              className="mb-1 inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Dharauti
            </Link>
            <h1 className="text-3xl font-bold tracking-tight">Dharauti Report</h1>
            <p className="text-muted-foreground">
              Every student currently holding a dharauti balance, grouped by class, section,
              and batch.
            </p>
          </div>
          <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`mr-2 h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-gray-500">Total held</p>
              <p className="text-2xl font-bold">{fmt(data?.totalBalance ?? 0)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-gray-500">Students with a balance</p>
              <p className="text-2xl font-bold">{data?.totalStudents ?? 0}</p>
            </CardContent>
          </Card>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center p-16 text-gray-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading...
          </div>
        ) : groups.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center text-sm text-gray-500">
              No student currently holds a dharauti balance.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {groups.map((group, idx) => {
              const label = group.className
                ? [group.className, group.sectionName, group.batchName]
                    .filter(Boolean)
                    .join(" · ")
                : "No current enrollment (graduated / left)";
              return (
                <Card key={`${group.classId}-${group.sectionId}-${group.batchId}-${idx}`}>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0">
                    <CardTitle className="text-base">{label}</CardTitle>
                    <span className="text-sm font-semibold tabular-nums text-gray-700">
                      {fmt(group.subtotal)}
                    </span>
                  </CardHeader>
                  <CardContent className="p-0">
                    <table className="w-full text-sm">
                      <thead className="border-y bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60">
                        <tr>
                          <th className="px-3 py-2 font-medium">Student</th>
                          <th className="px-3 py-2 text-right font-medium">Balance</th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.students.map((s) => (
                          <tr
                            key={s.studentUserId}
                            className="border-b border-gray-100 last:border-b-0 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/50"
                          >
                            <td className="px-3 py-2">{s.fullname}</td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              {fmt(s.balance)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
