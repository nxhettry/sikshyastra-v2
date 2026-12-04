import { useCallback, useMemo, useState } from "react";

import { toDayKey } from "@/lib/calendar";
import { useAcademicYears } from "@/hooks/useAcademicYears";
import {
  sessionDraftError,
  sessionInputOf,
  type SessionDraft,
} from "@/lib/fee-structure";

type DefaultYear = { title: string; startDate: string; endDate: string };

const EMPTY_SESSION: SessionDraft = { cycle: "MONTHLY", startDate: "", endDate: "", semesters: [] };

/**
 * Fee setup for a new course: its billing system and its
 * session in the current academic year (prefilled with the year's dates).
 */
export function useCourseFeeSetup() {
  const { data } = useAcademicYears({ status: "all", isDefault: true });
  const year: DefaultYear | undefined = data?.data?.[0];

  const yearSession = useMemo<SessionDraft | null>(
    () =>
      year
        ? { ...EMPTY_SESSION, startDate: toDayKey(year.startDate) ?? "", endDate: toDayKey(year.endDate) ?? "" }
        : null,
    [year],
  );
  const [edited, setEdited] = useState<SessionDraft | null>(null);

  const session = edited ?? yearSession ?? EMPTY_SESSION;
  const error = yearSession ? sessionDraftError(session) : null;

  const payload = useCallback(() => {
    const custom =
      yearSession &&
      (session.cycle === "SEMESTER" ||
        session.startDate !== yearSession.startDate ||
        session.endDate !== yearSession.endDate);
    const { cycle, ...dates } = sessionInputOf(session);
    return {
      defaultBillingCycle: cycle,
      ...(custom && { session: dates }),
    };
  }, [session, yearSession]);

  const reset = useCallback(() => {
    setEdited(null);
  }, []);

  return {
    yearTitle: year?.title ?? null,
    session,
    setSession: setEdited,
    error,
    payload,
    reset,
  };
}
