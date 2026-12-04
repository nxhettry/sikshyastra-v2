"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Play,
  RefreshCw,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { accountingApi, type MonthlyBillingRun } from "@/service/accounting/api";
import { bsSuffix, formatBsMonthLabel } from "@/lib/bs-format";

// ── Helpers ──────────────────────────────────────────────────────────────────

function currentYearMonth(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function formatMonth(ym: string): string {
  const [year, month] = ym.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  const bsMonth = formatBsMonthLabel(ym);
  const bsSuffixStr = bsMonth === "—" ? "" : ` (${bsMonth})`;
  return `${date.toLocaleDateString("en-US", { month: "long", year: "numeric" })}${bsSuffixStr}`;
}

function formatDate(iso: string): string {
  return `${new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })}${bsSuffix(iso)}`;
}

// ── Aggregate run rows by billing month ──────────────────────────────────────

interface AggregatedRun {
  billingMonth: string;
  total: number;
  success: number;
  skipped: number;
  failed: number;
  totalBilled: number;
  runAt: string;
}

function aggregateRuns(rows: MonthlyBillingRun[]): AggregatedRun[] {
  const map = new Map<string, AggregatedRun>();

  for (const row of rows) {
    const existing = map.get(row.billingMonth);
    if (existing) {
      existing.total += 1;
      existing.success += row.status === "success" ? 1 : 0;
      existing.skipped += row.status === "skipped" ? 1 : 0;
      existing.failed += row.status === "failed" ? 1 : 0;
      existing.totalBilled += row.status === "success" ? row.amount : 0;
      if (row.runAt > existing.runAt) existing.runAt = row.runAt;
    } else {
      map.set(row.billingMonth, {
        billingMonth: row.billingMonth,
        total: 1,
        success: row.status === "success" ? 1 : 0,
        skipped: row.status === "skipped" ? 1 : 0,
        failed: row.status === "failed" ? 1 : 0,
        totalBilled: row.status === "success" ? row.amount : 0,
        runAt: row.runAt,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) =>
    b.billingMonth.localeCompare(a.billingMonth)
  );
}

// ── Component ─────────────────────────────────────────────────────────────────

export function FeeProcessingCard() {
  const queryClient = useQueryClient();
  const [billingMonth, setBillingMonth] = useState("");
  const [showHistory, setShowHistory] = useState(false);

  const { data: runsData, isLoading: runsLoading } = useQuery({
    queryKey: ["billing-runs"],
    queryFn: () => accountingApi.listBillingRuns(),
    refetchOnWindowFocus: false,
  });

  const runMutation = useMutation({
    mutationFn: (month?: string) => accountingApi.runMonthlyBilling(month || undefined),
    onSuccess: (result) => {
      toast.success(
        `Billing complete for ${formatMonth(result.billingMonth)}: ` +
          `${result.successCount} charged, ${result.skippedCount} skipped` +
          (result.failedCount ? `, ${result.failedCount} failed` : "")
      );
      queryClient.invalidateQueries({ queryKey: ["billing-runs"] });
      setBillingMonth("");
    },
    onError: () => {
      toast.error("Failed to run fee processing. Please try again.");
    },
  });

  const handleRun = () => {
    const month = billingMonth.trim() || undefined;
    runMutation.mutate(month);
  };

  const aggregated = runsData?.runs ? aggregateRuns(runsData.runs) : [];
  const recentRuns = aggregated.slice(0, showHistory ? undefined : 3);

  return (
    <div className="space-y-5">
      {/* Trigger section */}
      <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl space-y-4">
        <div>
          <h4 className="font-semibold text-gray-900 dark:text-gray-100 text-sm">
            Run Fee Processing
          </h4>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Charges all active students based on their fee rules for the selected
            month. Leaves an idempotency guard so re-running the same month is safe.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="billingMonth" className="text-sm">
            Billing Month (optional)
          </Label>
          <Input
            id="billingMonth"
            type="month"
            value={billingMonth}
            onChange={(e) => setBillingMonth(e.target.value)}
            max={currentYearMonth()}
            className="bg-white dark:bg-gray-900 w-52"
            placeholder="YYYY-MM"
          />
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Leave blank to process the current month. Use a past date to backfill.
          </p>
        </div>

        <Button
          onClick={handleRun}
          disabled={runMutation.isPending}
          className="bg-black dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-gray-200"
        >
          {runMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <Play className="h-4 w-4 mr-2" />
              Run Now
            </>
          )}
        </Button>
      </div>

      {/* Recent runs */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold text-gray-900 dark:text-gray-100 text-sm">
            Recent Runs
          </h4>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => queryClient.invalidateQueries({ queryKey: ["billing-runs"] })}
            className="h-7 px-2 text-xs text-gray-500 dark:text-gray-400"
          >
            <RefreshCw className="h-3 w-3 mr-1" />
            Refresh
          </Button>
        </div>

        {runsLoading ? (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
          </div>
        ) : recentRuns.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400 py-4 text-center">
            No billing runs recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-700 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
            {recentRuns.map((run) => (
              <RunRow key={run.billingMonth} run={run} />
            ))}
          </div>
        )}

        {aggregated.length > 3 && (
          <button
            onClick={() => setShowHistory((p) => !p)}
            className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 mt-1"
          >
            {showHistory ? (
              <>
                <ChevronUp className="h-3 w-3" />
                Show less
              </>
            ) : (
              <>
                <ChevronDown className="h-3 w-3" />
                Show all {aggregated.length} months
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}

// ── Run row ───────────────────────────────────────────────────────────────────

function RunRow({ run }: { run: AggregatedRun }) {
  const hasFailures = run.failed > 0;
  const allSkipped = run.success === 0 && run.skipped === run.total;

  return (
    <div className="flex items-center justify-between px-4 py-3 bg-white dark:bg-gray-900 text-sm">
      <div className="flex items-center gap-3 min-w-0">
        {hasFailures ? (
          <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" />
        ) : allSkipped ? (
          <XCircle className="h-4 w-4 text-gray-400 shrink-0" />
        ) : (
          <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
        )}
        <div className="min-w-0">
          <p className="font-medium text-gray-900 dark:text-gray-100 truncate">
            {formatMonth(run.billingMonth)}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {formatDate(run.runAt)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 ml-4">
        {run.success > 0 && (
          <Badge className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300 border-0 text-xs px-2">
            {run.success} charged
          </Badge>
        )}
        {run.skipped > 0 && (
          <Badge className="bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300 border-0 text-xs px-2">
            {run.skipped} skipped
          </Badge>
        )}
        {run.failed > 0 && (
          <Badge className="bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300 border-0 text-xs px-2">
            {run.failed} failed
          </Badge>
        )}
        {run.totalBilled > 0 && (
          <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 ml-1">
            Rs. {run.totalBilled.toLocaleString()}
          </span>
        )}
      </div>
    </div>
  );
}
