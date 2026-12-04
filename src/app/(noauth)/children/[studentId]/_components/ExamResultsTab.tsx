"use client";

import { BookOpen, CheckCircle, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useChildResults } from "@/hooks/useChildData";
import { ExamResult } from "@/service/student-pwa/api";
import { cn } from "@/lib/utils";
import { bsSuffix } from "@/lib/bs-format";

function Skeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-24 bg-gray-100 dark:bg-gray-900 rounded-2xl" />
      ))}
    </div>
  );
}

function ResultCard({ result }: { result: ExamResult }) {
  const isPassed = result.passStatus?.toLowerCase() === "pass";
  const isFailed = result.passStatus?.toLowerCase() === "fail";
  const scorePercent =
    result.fullMarks && result.marksObtained != null
      ? Math.round((result.marksObtained / result.fullMarks) * 100)
      : null;

  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 dark:text-gray-100 truncate">{result.exam?.title}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            {result.exam?.startDate
              ? new Date(result.exam.startDate).toLocaleDateString("en-US", { month: "short", year: "numeric" }) + bsSuffix(result.exam.startDate)
              : ""}
          </p>
        </div>
        {result.passStatus && (
          <Badge
            className={cn(
              "shrink-0",
              isPassed
                ? "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300 hover:bg-green-100"
                : "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300 hover:bg-red-100"
            )}
          >
            {isPassed ? (
              <span className="flex items-center gap-1"><CheckCircle className="h-3 w-3" /> Pass</span>
            ) : (
              <span className="flex items-center gap-1"><XCircle className="h-3 w-3" /> Fail</span>
            )}
          </Badge>
        )}
      </div>

      {result.isAbsent ? (
        <p className="text-sm text-gray-400 dark:text-gray-600 italic">Absent</p>
      ) : (
        <div className="flex items-center gap-4 text-sm">
          <span className="text-gray-500 dark:text-gray-400">
            Marks:{" "}
            <span className="font-semibold text-gray-900 dark:text-gray-100">
              {result.marksObtained ?? "—"} / {result.fullMarks ?? "—"}
            </span>
          </span>
          {scorePercent != null && (
            <span className={cn("font-semibold", scorePercent >= 40 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400")}>
              {scorePercent}%
            </span>
          )}
          {result.grade && (
            <Badge variant="outline" className="text-xs">
              {result.grade}
            </Badge>
          )}
        </div>
      )}
    </div>
  );
}

export function ExamResultsTab({ studentUserId }: { studentUserId: string }) {
  const { data, isLoading } = useChildResults(studentUserId);
  const results = data?.results ?? [];

  if (isLoading) return <Skeleton />;

  if (results.length === 0) {
    return (
      <div className="text-center py-14 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800">
        <BookOpen className="h-12 w-12 mx-auto mb-3 text-gray-300 dark:text-gray-700" />
        <p className="font-medium text-gray-500 dark:text-gray-400">No exam results yet</p>
        <p className="text-xs text-gray-400 dark:text-gray-600 mt-1">Results will appear here once published</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {results.map((result) => (
        <ResultCard key={result.id} result={result} />
      ))}
    </div>
  );
}
