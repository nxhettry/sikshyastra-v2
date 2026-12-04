"use client";

import { memo, useCallback } from "react";

import { Label } from "@/components/ui/label";
import type { SessionDraft } from "@/lib/fee-structure";
import type { BillingCycle } from "@/service/accounting/api";
import { CycleSelect } from "./BillingSelects";
import { SessionFields } from "./SessionFields";

interface Props {
  yearTitle: string | null;
  session: SessionDraft;
  onSessionChange: (session: SessionDraft) => void;
}

/** The fee section of the new-course form. */
export const CourseFeeSetup = memo(function CourseFeeSetup({
  yearTitle,
  session,
  onSessionChange,
}: Props) {
  const setCycle = useCallback(
    (cycle: BillingCycle) => onSessionChange({ ...session, cycle }),
    [onSessionChange, session],
  );

  return (
    <div className="space-y-4 border-t pt-4">
      <div>
        <Label>Fees</Label>
        <p className="text-xs text-gray-500">
          {yearTitle
            ? `How this course is billed and its session in ${yearTitle}. Bills start at the session start and stop at its end.`
            : "How this course is billed. Its session dates can be set once an academic year exists."}
        </p>
      </div>

      {yearTitle ? (
        <SessionFields value={session} onChange={onSessionChange} />
      ) : (
        <div className="space-y-1">
          <Label className="text-xs">Billed</Label>
          <CycleSelect value={session.cycle} onChange={setCycle} />
        </div>
      )}

      <p className="text-[11px] text-gray-400">
        Students joining mid-session are billed from the session start.
      </p>
    </div>
  );
});
