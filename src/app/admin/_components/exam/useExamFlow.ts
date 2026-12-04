"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { academicYearApi } from "@/service/academic-year/api";
import { classApi } from "@/service/class/api";
import { examApi } from "@/service/exam/api";
import { subjectApi } from "@/service/subject/api";
import { HOLIDAY_VALUE, isHoliday } from "./constants";
import { enumerateDays } from "./utils";
import type {
  AcademicYearOption,
  ClassSection,
  ExamType,
  ScheduleMap,
  Subject,
} from "./types";

export type ExamDetail = {
  id: string;
  retakeOfId?: string | null;
  retakeRound?: number;
  title: string;
  academicYear: string;
  examType?: ExamType;
  startDate: string;
  endDate: string;
  description?: string;
  classSectionIds: string[];
  dates: string[];
  finalized: boolean;
  finalizedAt?: string | null;
  allowEditsAfterFinalize: boolean;
  isCompleted: boolean;
  completedAt?: string | null;
  resultEntryEnabled: boolean;
  resultsPublishedAt?: string | null;
  resultsLockedAt?: string | null;
  schedules?: Array<{
    classSectionId: string;
    examDate: string;
    subjectId: string | null;
  }>;
};

export type AuditLog = {
  id: string;
  action: string;
  actor: string;
  timestamp: string;
};

export type DraftVersion = {
  id: string;
  label: string;
  status: "Draft" | "Finalized";
  createdAt: string;
};

type RawClass = {
  id?: string;
  _id?: string;
  name: string;
  grade?: string;
  parentClass?:
    | string
    | { id?: string; _id?: string; name?: string; grade?: string }
    | null;
};

type RawSubject = {
  id?: string;
  _id?: string;
  name: string;
  code?: string;
  classId?: string;
};

type RawYear = {
  id?: string;
  _id?: string;
  title?: string;
  name?: string;
};

export function useExamFlow(examId: string) {
  const [exam, setExam] = useState<ExamDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Reference data — fetched once.
  const [academicYears, setAcademicYears] = useState<AcademicYearOption[]>([]);
  const [classSections, setClassSections] = useState<ClassSection[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [referenceLoading, setReferenceLoading] = useState(true);

  // Editable schedule state — mirrored to/from the hydrated exam.
  const [title, setTitle] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [academicYearId, setAcademicYearId] = useState("");
  const [examType, setExamType] = useState<ExamType>("TERMINAL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [description, setDescription] = useState("");
  const [classSectionIds, setClassSectionIds] = useState<string[]>([]);
  const [schedule, setSchedule] = useState<ScheduleMap>({});
  const [allowEditsAfterFinalize, setAllowEditsAfterFinalize] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  const dirtyRef = useRef(false);
  dirtyRef.current = dirty;

  // ── Reference data load (classes, subjects, academic years) ─────────────────
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [yearsEnv, classRes, subjectRes] = await Promise.all([
          academicYearApi.getAll().catch(() => ({ data: [] as RawYear[] })),
          classApi
            .getAll({ isActive: true })
            .catch(() => ({ classes: [] as RawClass[] })),
          subjectApi
            .getAll({ isActive: true })
            .catch(() => ({ subjects: [] as RawSubject[] })),
        ]);
        if (cancelled) return;

        const yearsRaw = (
          yearsEnv as { data?: RawYear[] | { items?: RawYear[] } }
        ).data;
        const yearList: RawYear[] = Array.isArray(yearsRaw)
          ? yearsRaw
          : (yearsRaw?.items ?? []);
        setAcademicYears(
          yearList
            .map((y) => ({
              id: y.id || y._id || "",
              title: y.title || y.name || "",
            }))
            .filter((o) => o.id && o.title),
        );

        const classList: RawClass[] =
          (classRes as { classes?: RawClass[] })?.classes ?? [];
        const classById = new Map<string, RawClass>();
        classList.forEach((row) => {
          const id = row.id ?? row._id ?? "";
          if (id) classById.set(id, row);
        });
        setClassSections(
          classList.map((row) => {
            const id = row.id ?? row._id ?? "";
            const parent = row.parentClass;
            let className = row.name;
            let sectionName = row.grade || "—";
            let parentClassId: string | undefined;
            if (parent) {
              if (typeof parent === "string") {
                const parentRow = classById.get(parent);
                className = parentRow?.name || "Class";
                sectionName = row.name;
                parentClassId = parent;
              } else {
                className = parent.name || "Class";
                sectionName = row.name;
                parentClassId = parent.id ?? parent._id;
              }
            }
            return { id, className, sectionName, parentClassId };
          }),
        );

        const subjectList: RawSubject[] =
          (subjectRes as { subjects?: RawSubject[] })?.subjects ?? [];
        setSubjects(
          subjectList.map((row) => ({
            id: row.id ?? row._id ?? "",
            name: row.name,
            code: row.code ?? "",
            classId: row.classId ?? "",
          })),
        );
      } catch (err) {
        console.error("Failed to load reference data", err);
      } finally {
        if (!cancelled) setReferenceLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  // ── Hydrate the exam ────────────────────────────────────────────────────────
  const hydrate = useCallback(async () => {
    if (!examId) return;
    setLoading(true);
    setError(null);
    try {
      const e = (await examApi.getById(examId)) as ExamDetail;
      setExam(e);
      setTitle(e.title);
      setAcademicYear(e.academicYear);
      setExamType(e.examType ?? "TERMINAL");
      setStartDate(e.startDate.slice(0, 10));
      setEndDate(e.endDate.slice(0, 10));
      setDescription(e.description || "");
      setClassSectionIds(e.classSectionIds || []);
      setAllowEditsAfterFinalize(e.allowEditsAfterFinalize);
      const m: ScheduleMap = {};
      (e.schedules || []).forEach((entry) => {
        if (!m[entry.classSectionId]) m[entry.classSectionId] = {};
        m[entry.classSectionId][entry.examDate] = entry.subjectId || "";
      });
      setSchedule(m);
      setDirty(false);
    } catch (err) {
      console.error("Hydrate exam failed", err);
      setError(err instanceof Error ? err.message : "Failed to load exam.");
    } finally {
      setLoading(false);
    }
  }, [examId]);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  // Resolve academicYearId from the loaded title once both are present.
  useEffect(() => {
    if (!academicYear || academicYears.length === 0) return;
    const m = academicYears.find((y) => y.title === academicYear);
    if (m && m.id !== academicYearId) setAcademicYearId(m.id);
  }, [academicYear, academicYears, academicYearId]);

  // ── Derived: schedule columns + missing/conflict summary ────────────────────
  const scheduleDates = useMemo(
    () => enumerateDays(startDate, endDate),
    [startDate, endDate],
  );

  // Trim schedule entries to current dates/classes so a date narrowing doesn't
  // leak stale state.
  useEffect(() => {
    setSchedule((prev) => {
      const next: ScheduleMap = { ...prev };
      let changed = false;
      Object.keys(next).forEach((classId) => {
        if (!classSectionIds.includes(classId)) {
          delete next[classId];
          changed = true;
          return;
        }
        const cols = next[classId] ?? {};
        Object.keys(cols).forEach((d) => {
          if (!scheduleDates.includes(d)) {
            delete cols[d];
            changed = true;
          }
        });
        next[classId] = cols;
      });
      return changed ? next : prev;
    });
  }, [classSectionIds, scheduleDates]);

  const selectedClasses = useMemo(
    () => classSections.filter((c) => classSectionIds.includes(c.id)),
    [classSections, classSectionIds],
  );

  const conflictSummary = useMemo(() => {
    const conflictCells = new Set<string>();
    const conflictRows: Array<{
      classId: string;
      subjectId: string;
      count: number;
    }> = [];
    classSectionIds.forEach((classId) => {
      const rows = schedule[classId] || {};
      const grouped: Record<string, string[]> = {};
      Object.entries(rows).forEach(([date, subjectId]) => {
        if (!subjectId || isHoliday(subjectId)) return;
        (grouped[subjectId] ??= []).push(date);
      });
      Object.entries(grouped).forEach(([subjectId, dates]) => {
        if (dates.length > 1) {
          conflictRows.push({ classId, subjectId, count: dates.length });
          dates.forEach((d) => conflictCells.add(`${classId}-${d}`));
        }
      });
    });
    return { conflictCells, conflictRows };
  }, [classSectionIds, schedule]);

  const missingCount = useMemo(() => {
    let n = 0;
    classSectionIds.forEach((classId) => {
      scheduleDates.forEach((d) => {
        if (!schedule[classId]?.[d]) n += 1;
      });
    });
    return n;
  }, [classSectionIds, schedule, scheduleDates]);

  // ── Edit handlers ───────────────────────────────────────────────────────────
  const handleCellChange = useCallback(
    (classSectionId: string, examDate: string, subjectId: string) => {
      setSchedule((prev) => {
        const row = prev[classSectionId] ?? {};
        return {
          ...prev,
          [classSectionId]: { ...row, [examDate]: subjectId || HOLIDAY_VALUE },
        };
      });
      setDirty(true);
    },
    [],
  );

  const handleAcademicYearPick = useCallback(
    (id: string, option: AcademicYearOption | null) => {
      setAcademicYearId(id);
      if (option) setAcademicYear(option.title);
      setDirty(true);
    },
    [],
  );

  // Wrap setters so they flip dirty.
  const setTitleDirty = (v: string) => {
    setTitle(v);
    setDirty(true);
  };
  const setExamTypeDirty = (v: ExamType) => {
    setExamType(v);
    setDirty(true);
  };
  const setStartDateDirty = (v: string) => {
    setStartDate(v);
    setDirty(true);
  };
  const setEndDateDirty = (v: string) => {
    setEndDate(v);
    setDirty(true);
  };
  const setDescriptionDirty = (v: string) => {
    setDescription(v);
    setDirty(true);
  };
  const setClassSectionIdsDirty = (next: string[]) => {
    setClassSectionIds(next);
    setDirty(true);
  };

  // ── Persistence ─────────────────────────────────────────────────────────────
  const buildPayload = useCallback(() => {
    const schedules = classSectionIds.flatMap((classSectionId) =>
      scheduleDates.map((examDate) => ({
        classSectionId,
        examDate,
        subjectId: schedule[classSectionId]?.[examDate] || null,
      })),
    );
    return {
      title,
      academicYear,
      examType,
      startDate,
      endDate,
      description: description || undefined,
      classSectionIds,
      dates: scheduleDates,
      schedules,
      allowEditsAfterFinalize,
    };
  }, [
    title,
    academicYear,
    examType,
    startDate,
    endDate,
    description,
    classSectionIds,
    scheduleDates,
    schedule,
    allowEditsAfterFinalize,
  ]);

  const saveDraft = useCallback(async () => {
    if (!examId) return false;
    try {
      setSaving(true);
      await examApi.update(examId, buildPayload());
      await examApi.saveDraft(examId, "Draft saved");
      setLastSavedAt(new Date().toISOString());
      setDirty(false);
      toast.success("Draft saved.");
      return true;
    } catch (err) {
      console.error("Save draft failed", err);
      toast.error(
        err instanceof Error && err.message
          ? err.message
          : "Failed to save draft.",
      );
      return false;
    } finally {
      setSaving(false);
    }
  }, [examId, buildPayload]);

  const finalize = useCallback(async () => {
    if (!examId) return false;
    if (missingCount > 0) {
      toast.error(
        `Fill every cell before finalizing — ${missingCount} slot${missingCount === 1 ? "" : "s"} empty.`,
      );
      return false;
    }
    if (conflictSummary.conflictRows.length > 0) {
      toast.error("Resolve subject conflicts before finalizing.");
      return false;
    }
    try {
      setSaving(true);
      // Persist any in-flight edits first so the finalize snapshot is current.
      await examApi.update(examId, buildPayload());
      await examApi.finalize(examId, {
        label: "Finalized schedule",
        allowEditsAfterFinalize,
      });
      await hydrate();
      toast.success("Exam schedule finalized.");
      return true;
    } catch (err) {
      console.error("Finalize failed", err);
      toast.error(
        err instanceof Error && err.message
          ? err.message
          : "Failed to finalize exam.",
      );
      return false;
    } finally {
      setSaving(false);
    }
  }, [
    examId,
    buildPayload,
    allowEditsAfterFinalize,
    missingCount,
    conflictSummary,
    hydrate,
  ]);

  const markCompleted = useCallback(async () => {
    if (!examId) return false;
    try {
      await examApi.markCompleted(examId);
      await hydrate();
      toast.success("Exam marked as completed.");
      return true;
    } catch (err) {
      console.error("Mark completed failed", err);
      toast.error(
        err instanceof Error && err.message
          ? err.message
          : "Failed to mark exam completed.",
      );
      return false;
    }
  }, [examId, hydrate]);

  return {
    // load state
    loading,
    error,
    referenceLoading,
    exam,
    refresh: hydrate,

    // reference data
    academicYears,
    classSections,
    subjects,

    // editable schedule fields
    title,
    setTitle: setTitleDirty,
    academicYear,
    academicYearId,
    examType,
    setExamType: setExamTypeDirty,
    handleAcademicYearPick,
    startDate,
    setStartDate: setStartDateDirty,
    endDate,
    setEndDate: setEndDateDirty,
    description,
    setDescription: setDescriptionDirty,
    classSectionIds,
    setClassSectionIds: setClassSectionIdsDirty,
    schedule,
    handleCellChange,
    allowEditsAfterFinalize,
    setAllowEditsAfterFinalize,

    // derived
    scheduleDates,
    selectedClasses,
    conflictSummary,
    missingCount,

    // status flags
    dirty,
    saving,
    lastSavedAt,

    // actions
    saveDraft,
    finalize,
    markCompleted,
  };
}
