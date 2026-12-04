"use client";

import { useCallback } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAcademicTerms, useSetTermStatus } from "@/hooks/useAcademicTerms";

/**
 * A year's terms. They are generated with the year itself from its type, so
 * there is nothing to create here — the only decision an operator makes is
 * which term is currently running, which is what admission and rollover
 * default to when none is named explicitly.
 */
export function AcademicYearTerms({
  academicYearId,
  canManage,
}: {
  academicYearId: string;
  canManage: boolean;
}) {
  const { data: terms = [], isLoading } = useAcademicTerms(academicYearId);
  const setStatus = useSetTermStatus(academicYearId);

  const markRunning = useCallback(
    async (id: string, name: string) => {
      try {
        await setStatus.mutateAsync({ id, status: "active" });
        toast.success(`${name} is now the running term`);
      } catch (error) {
        toast.error((error as Error).message || "Could not update this term");
      }
    },
    [setStatus],
  );

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-xs text-gray-500">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        Loading terms…
      </div>
    );
  }

  if (terms.length === 0) {
    return <p className="text-xs text-gray-500">No terms generated for this year.</p>;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {terms.map((term) => {
        const isRunning = term.status === "active";
        return (
          <div
            key={term.id}
            className="rounded-md border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs dark:border-gray-700 dark:bg-gray-900"
          >
            <div className="flex items-center gap-1.5">
              <span className="font-medium text-gray-800 dark:text-gray-100">{term.name}</span>
              {isRunning && (
                <Badge className="bg-emerald-600 text-[10px] text-white">Running</Badge>
              )}
              {term.status === "closed" && (
                <Badge variant="outline" className="text-[10px] text-gray-500">
                  Closed
                </Badge>
              )}
            </div>
            {canManage && !isRunning && term.status !== "closed" && (
              <Button
                variant="ghost"
                size="sm"
                className="mt-1 h-6 px-1.5 text-[11px]"
                disabled={setStatus.isPending}
                onClick={() => markRunning(term.id, term.name)}
              >
                Mark running
              </Button>
            )}
          </div>
        );
      })}
    </div>
  );
}
