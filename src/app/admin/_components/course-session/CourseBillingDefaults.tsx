"use client";

import { memo, useCallback } from "react";
import { toast } from "sonner";

import { useUpdateCourse, type Course } from "@/hooks/useCourses";
import { BILLING_CYCLE_OPTIONS } from "@/lib/fee-structure";
import type { BillingCycle } from "@/service/accounting/api";
import { CycleSelect } from "./BillingSelects";

interface Props {
  course: Pick<Course, "id" | "defaultBillingCycle">;
  canManage: boolean;
}

/** A course card's billing system. */
export const CourseBillingDefaults = memo(function CourseBillingDefaults({ course, canManage }: Props) {
  const { mutate, isPending } = useUpdateCourse();

  const setCycle = useCallback(
    (defaultBillingCycle: BillingCycle) =>
      mutate(
        { id: course.id, data: { defaultBillingCycle } },
        {
          onSuccess: () => toast.success("Billing updated"),
          onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to update course"),
        },
      ),
    [mutate, course.id],
  );

  if (!canManage) {
    const cycle = BILLING_CYCLE_OPTIONS.find((o) => o.value === course.defaultBillingCycle)?.label;
    return <p className="text-xs text-gray-500">Billed {cycle?.toLowerCase() ?? "monthly"}</p>;
  }

  return (
    <div className="space-y-1">
      <p className="text-[11px] text-gray-500">Billed (default)</p>
      <CycleSelect
        value={course.defaultBillingCycle}
        onChange={setCycle}
        disabled={isPending}
        className="h-8 text-xs"
      />
    </div>
  );
});
