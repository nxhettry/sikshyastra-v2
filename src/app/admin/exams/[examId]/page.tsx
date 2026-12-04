"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  ChevronRight,
  Home,
  Loader2,
  Save,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { studentRecordsApi } from "@/service/student-records/api";
import { loadMarksRoster } from "@/service/student-records/marks-roster";
import { examApi, type SymbolNumberEntry } from "@/service/exam/api";
import { usePermission } from "@/hooks/usePermission";
import { useGradingScale } from "@/hooks/useGradingScale";
import type { GradingBand } from "@/app/admin/_components/exam/constants";
import { ExamDetailsStep } from "@/app/admin/_components/exam/ExamDetailsStep";
import { ScheduleBuilderStep } from "@/app/admin/_components/exam/ScheduleBuilderStep";
import { FinalizePanel } from "@/app/admin/_components/exam/FinalizePanel";
import { AdmitCardPanel } from "@/app/admin/_components/exam/AdmitCardPanel";
import { PublishPanel } from "@/app/admin/_components/exam/PublishPanel";
import { MarksEntryPanel } from "@/app/admin/_components/exam/MarksEntryPanel";
import { SendMarksEntryDialog } from "@/app/admin/_components/exam/SendMarksEntryDialog";
import { useMarksAssignments } from "@/app/admin/_components/exam/useMarksAssignments";
import { useReturnExamAssignment } from "@/hooks/useExam";
import {
  ExamFlowStepper,
  type ExamFlowStep,
} from "@/app/admin/_components/exam/ExamFlowStepper";
import { useExamFlow } from "@/app/admin/_components/exam/useExamFlow";
import {
  computeGrade,
  formatLongDate,
} from "@/app/admin/_components/exam/utils";
import { HOLIDAY_LABEL, HOLIDAY_VALUE, isHoliday } from "@/app/admin/_components/exam/constants";
import type { ClassSection } from "@/app/admin/_components/exam/types";
import { PrintPreviewDialog } from "@/components/printing/PrintPreviewDialog";
import { isDuplicateSection } from "@/lib/class-label";
import { mapScheduleToExamRoutineData } from "@/lib/printing";
import { useSchoolBrand } from "@/hooks/useSchoolBrand";
import { bsSuffix } from "@/lib/bs-format";

type ResultRow = {
  studentId: string;
  name: string;
  rollNo: string;
  symbolNo?: string | null;
  marksObtained: number | null;
  fullMarks: number | null;
  passMarks: number | null;
  theoryMarks: number | null;
  practicalMarks: number | null;
  grade: string | null;
  gradePoint: number | null;
  attendanceStatus: string | null;
  passStatus: string | null;
  remarks: string | null;
  isAbsent: boolean;
};

type DraftVersion = {
  id: string;
  label: string;
  status: "Draft" | "Finalized";
  createdAt: string;
};

type AuditLog = {
  id: string;
  action: string;
  actor: string;
  timestamp: string;
};

const STEP_PARAM_KEY = "step";
const CLASS_PARAM_KEY = "class";
const SUBJECT_PARAM_KEY = "subject";

const isValidStep = (v: string | null): v is ExamFlowStep =>
  v === "schedule" ||
  v === "finalize" ||
  v === "marks" ||
  v === "publish" ||
  v === "done";

function deriveResultRow(
  row: ResultRow,
  scale?: readonly GradingBand[] | null,
): ResultRow {
  const hasBreakdown = row.theoryMarks !== null || row.practicalMarks !== null;
  const breakdownTotal = (row.theoryMarks ?? 0) + (row.practicalMarks ?? 0);
  const totalMarks = hasBreakdown ? breakdownTotal : row.marksObtained;
  const computed = computeGrade(totalMarks, row.fullMarks, scale);
  const grade = computed.grade ?? row.grade;
  const gradePoint = computed.gradePoint ?? row.gradePoint;
  const passStatus = row.isAbsent
    ? "Absent"
    : totalMarks === null
      ? null
      : row.passMarks !== null
      ? totalMarks >= row.passMarks
        ? "Pass"
        : "Fail"
      : null;
  const attendanceStatus = row.isAbsent
    ? "Absent"
    : (row.attendanceStatus ?? "Present");
  return {
    ...row,
    marksObtained: hasBreakdown ? breakdownTotal : row.marksObtained,
    grade,
    gradePoint,
    passStatus,
    attendanceStatus,
  };
}

export default function ExamFlowPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const examId = params.examId as string;

  const { hasAny } = usePermission();
  const canUnlock = hasAny([
    "results:manage",
    "results:review",
    "results:publish",
  ]);
  const canAssign = hasAny(["results:manage"]);
  const { scale: gradingScale } = useGradingScale();

  const flow = useExamFlow(examId);
  const {
    exam,
    loading,
    error,
    referenceLoading,
    academicYears,
    classSections,
    subjects,
    title,
    setTitle,
    academicYear,
    academicYearId,
    examType,
    setExamType,
    handleAcademicYearPick,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    description,
    setDescription,
    classSectionIds,
    setClassSectionIds,
    schedule,
    handleCellChange,
    allowEditsAfterFinalize,
    setAllowEditsAfterFinalize,
    scheduleDates,
    selectedClasses,
    conflictSummary,
    missingCount,
    dirty,
    saving,
    lastSavedAt,
    saveDraft,
    finalize,
    markCompleted,
    refresh,
  } = flow;

  // ── URL params ──────────────────────────────────────────────────────────────
  const stepParam = searchParams.get(STEP_PARAM_KEY);
  const classParam = searchParams.get(CLASS_PARAM_KEY) || "";
  const subjectParam = searchParams.get(SUBJECT_PARAM_KEY) || "";
  const currentStep: ExamFlowStep = isValidStep(stepParam)
    ? stepParam
    : "schedule";

  const updateParams = useCallback(
    (patch: Partial<Record<string, string | null>>) => {
      const next = new URLSearchParams(searchParams.toString());
      Object.entries(patch).forEach(([k, v]) => {
        if (v === null || v === "") next.delete(k);
        else next.set(k, v as string);
      });
      router.replace(`?${next.toString()}`, { scroll: false });
    },
    [router, searchParams],
  );

  const setStep = useCallback(
    (step: ExamFlowStep) => {
      updateParams({
        [STEP_PARAM_KEY]: step,
        // leaving marks step clears the drill-down; entering marks keeps params
        ...(step === "marks"
          ? {}
          : { [CLASS_PARAM_KEY]: null, [SUBJECT_PARAM_KEY]: null }),
      });
    },
    [updateParams],
  );

  // ── Print exam routine ──────────────────────────────────────────────────────
  const { data: schoolBrand } = useSchoolBrand();
  const [printClassId, setPrintClassId] = useState<string | null>(null);
  const [printOpen, setPrintOpen] = useState(false);

  const handlePrintClass = useCallback((classItem: ClassSection) => {
    setPrintClassId(classItem.id);
    setPrintOpen(true);
  }, []);

  const examRoutineData = useMemo(() => {
    if (!printClassId || !schoolBrand) return null;
    const classItem = selectedClasses.find((c) => c.id === printClassId);
    if (!classItem) return null;

    const subjectNamesById: Record<string, string> = { [HOLIDAY_VALUE]: HOLIDAY_LABEL };
    subjects.forEach((s) => { subjectNamesById[s.id] = s.name; });

    const schedules = scheduleDates
      .map((date, index) => {
        const subjectId = schedule[classItem.id]?.[date];
        if (!subjectId) return null;
        return {
          id: `${classItem.id}-${index}`,
          examDate: date,
          subjectId,
          startTime: null,
          endTime: null,
          room: null,
        };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null);

    return mapScheduleToExamRoutineData({
      school: schoolBrand,
      examTitle: title,
      examType,
      academicYear,
      classLabel: classItem.className,
      sectionLabel: classItem.sectionName,
      schedules,
      subjectNamesById,
    });
  }, [printClassId, schoolBrand, selectedClasses, subjects, scheduleDates, schedule, title, examType, academicYear]);

  // ── Step gating ─────────────────────────────────────────────────────────────
  const unlocked: Record<ExamFlowStep, boolean> = useMemo(
    () => ({
      schedule: true,
      finalize: classSectionIds.length > 0,
      marks: !!exam?.finalized,
      publish: !!exam?.finalized && !!exam?.isCompleted,
      done: !!exam?.resultsPublishedAt,
    }),
    [exam, classSectionIds.length],
  );

  const completed: Record<ExamFlowStep, boolean> = useMemo(
    () => ({
      schedule: !!exam?.finalized,
      finalize: !!exam?.finalized,
      marks: !!exam?.isCompleted,
      publish: !!exam?.resultsPublishedAt,
      done: !!exam?.resultsPublishedAt,
    }),
    [exam],
  );

  // If user lands on a locked step, bounce them to the latest unlocked.
  useEffect(() => {
    if (!exam) return;
    if (!unlocked[currentStep]) {
      const order: ExamFlowStep[] = [
        "schedule",
        "finalize",
        "marks",
        "publish",
        "done",
      ];
      const lastUnlocked = [...order].reverse().find((s) => unlocked[s]);
      if (lastUnlocked) setStep(lastUnlocked);
    }
  }, [exam, currentStep, unlocked, setStep]);

  // ── Teacher marks-entry assignments ─────────────────────────────────────────
  const {
    byPair: assignmentsByPair,
    teacherOptions,
    refetch: refetchAssignments,
  } = useMarksAssignments(examId);
  const returnAssignment = useReturnExamAssignment(examId);
  const [sendPairs, setSendPairs] = useState<
    Array<{ classSectionId: string; subjectId: string }> | null
  >(null);
  const closeSendDialog = useCallback(() => setSendPairs(null), []);

  // ── Marks-entry local state ─────────────────────────────────────────────────
  const [allResults, setAllResults] = useState<
    Array<{
      studentId: string;
      classSectionId: string;
      subjectId: string;
      publishedAt: string | null;
    }>
  >([]);
  const [classRosterCounts, setClassRosterCounts] = useState<
    Record<string, number>
  >({});
  const [marksRows, setMarksRows] = useState<ResultRow[]>([]);
  const [marksFullMarks, setMarksFullMarks] = useState("");
  const [marksPassMarks, setMarksPassMarks] = useState("");
  const [gridLoading, setGridLoading] = useState(false);
  const [marksDirty, setMarksDirty] = useState(false);
  const [marksSaving, setMarksSaving] = useState(false);
  const [marksLastSavedAt, setMarksLastSavedAt] = useState<string | null>(null);
  const [confirmCompleteOpen, setConfirmCompleteOpen] = useState(false);
  const [confirmUnlockOpen, setConfirmUnlockOpen] = useState(false);
  const [unlocking, setUnlocking] = useState(false);

  // A subject is locked if ANY existing row has publishedAt (i.e., a prior
  // "Mark as Completed" stuck). Drafts don't lock.
  const isSubjectLocked = useMemo(() => {
    if (!classParam || !subjectParam) return false;
    return allResults.some(
      (r) =>
        r.classSectionId === classParam &&
        r.subjectId === subjectParam &&
        !!r.publishedAt,
    );
  }, [allResults, classParam, subjectParam]);

  const handleUnlock = async () => {
    if (!examId || !classParam || !subjectParam) return;
    setUnlocking(true);
    try {
      await examApi.unlockResults(examId, {
        classSectionId: classParam,
        subjectId: subjectParam,
      });
      await Promise.all([refreshResultsIndex(), refetchAssignments()]);
      // Re-load the grid so publishedAt clears in row state too.
      // Toggling the subject param via no-op replace triggers the load effect.
      setMarksDirty(false);
      setMarksLastSavedAt(null);
      toast.success("Marks unlocked for editing.");
      setConfirmUnlockOpen(false);
    } catch (err) {
      console.error("Unlock failed", err);
      toast.error(
        err instanceof Error && err.message
          ? err.message
          : "Failed to unlock marks.",
      );
    } finally {
      setUnlocking(false);
    }
  };

  const refreshResultsIndex = useCallback(async () => {
    if (!examId) return;
    try {
      const res = (await examApi.listResults(examId)) as {
        items?: Array<{
          studentId: string;
          classSectionId: string;
          subjectId: string;
          publishedAt: string | null;
        }>;
      };
      setAllResults(res.items ?? []);
    } catch (err) {
      console.error("Load results index failed", err);
    }
  }, [examId]);

  // Initial results index when we enter the marks step.
  useEffect(() => {
    if (currentStep !== "marks") return;
    void refreshResultsIndex();
  }, [currentStep, refreshResultsIndex]);

  // Per-class roster counts so subject cards can show "x/y students entered".
  // Tries the section id first (matches the AdmissionWizard's flat-class quirk
  // covered in project_student_admission_paths) and falls back to parentClassId.
  useEffect(() => {
    if (currentStep !== "marks" || !exam?.schedules) return;
    const uniqueClassIds = Array.from(
      new Set(
        exam.schedules
          .map((s) => s.classSectionId)
          .filter((id): id is string => !!id),
      ),
    );
    if (uniqueClassIds.length === 0) return;
    let cancelled = false;
    (async () => {
      const counts: Record<string, number> = {};
      await Promise.all(
        uniqueClassIds.map(async (csId) => {
          try {
            const res = await studentRecordsApi.getAll({ sortBy: "classRoll",
              classId: csId,
              limit: 1,
              status: "active",
            });
            let total = res.pagination?.total ?? res.items?.length ?? 0;
            if (total === 0) {
              const cs = classSections.find((c) => c.id === csId);
              if (cs?.parentClassId) {
                const parentRes = await studentRecordsApi.getAll({ sortBy: "classRoll",
                  classId: cs.parentClassId,
                  limit: 1,
                  status: "active",
                });
                total =
                  parentRes.pagination?.total ?? parentRes.items?.length ?? 0;
              }
            }
            counts[csId] = total;
          } catch (err) {
            console.error("Roster count failed for", csId, err);
            counts[csId] = 0;
          }
        }),
      );
      if (!cancelled) setClassRosterCounts(counts);
    })();
    return () => {
      cancelled = true;
    };
  }, [currentStep, exam?.schedules, classSections]);

  // Derived: schedule (class, subject) pairs, filtered subject list per class,
  // and stats per subject for the cards.
  const marksEntryPairs = useMemo(() => {
    if (!exam?.schedules) return [];
    const seen = new Set<string>();
    const pairs: Array<{ classSectionId: string; subjectId: string }> = [];
    exam.schedules.forEach((entry) => {
      if (!entry.subjectId || isHoliday(entry.subjectId)) return;
      const key = `${entry.classSectionId}-${entry.subjectId}`;
      if (seen.has(key)) return;
      seen.add(key);
      pairs.push({
        classSectionId: entry.classSectionId,
        subjectId: entry.subjectId,
      });
    });
    return pairs;
  }, [exam]);

  const marksEntryClassIds = useMemo(() => {
    const seen = new Set<string>();
    const ordered: string[] = [];
    marksEntryPairs.forEach((p) => {
      if (!seen.has(p.classSectionId)) {
        seen.add(p.classSectionId);
        ordered.push(p.classSectionId);
      }
    });
    return ordered;
  }, [marksEntryPairs]);

  const marksEntrySubjectIdsForClass = useMemo(
    () =>
      marksEntryPairs
        .filter((p) => p.classSectionId === classParam)
        .map((p) => p.subjectId),
    [marksEntryPairs, classParam],
  );

  const subjectStats = useMemo(() => {
    const stats: Record<string, { entered: number; published: number }> = {};
    allResults.forEach((r) => {
      const key = `${r.classSectionId}|${r.subjectId}`;
      if (!stats[key]) stats[key] = { entered: 0, published: 0 };
      stats[key].entered += 1;
      if (r.publishedAt) stats[key].published += 1;
    });
    return stats;
  }, [allResults]);

  // Load students+results when a subject is selected via URL.
  useEffect(() => {
    if (currentStep !== "marks" || !classParam || !subjectParam || !examId)
      return;
    let cancelled = false;
    const load = async () => {
      setGridLoading(true);
      setMarksDirty(false);
      setMarksLastSavedAt(null);
      try {
        const classSection = classSections.find((cs) => cs.id === classParam);
        const [studentList, resultRes, symbolMap] = await Promise.all([
          loadMarksRoster({
            classId: classParam,
            subjectId: subjectParam,
            parentClassId: classSection?.parentClassId,
          }),
          examApi.listResults(examId, {
            classSectionId: classParam,
            subjectId: subjectParam,
          }),
          (async (): Promise<Map<string, string>> => {
            // Ensure every roster student has an issued symbol number for this
            // exam (additive — existing ones are skipped), then read them back so
            // the marks entry and the answer sheet use the system's symbol no.
            try {
              await examApi.generateSymbolNumbers(examId, {
                classSectionIds: [classParam],
              });
              const list = (await examApi.listSymbolNumbers(
                examId,
                classParam,
              )) as SymbolNumberEntry[];
              const map = new Map<string, string>();
              list.forEach((s) => map.set(s.studentId, s.symbolNo));
              return map;
            } catch (err) {
              console.error("Symbol number fetch failed", err);
              return new Map<string, string>();
            }
          })(),
        ]);
        const results = resultRes.items ?? [];
        const resultMap = new Map<string, any>();
        results.forEach((row: any) => resultMap.set(row.studentId, row));
        const eligibleStudents = exam?.retakeOfId
          ? studentList.filter((student) => resultMap.has(student.id) || (student.profile?.id ? resultMap.has(student.profile.id) : false))
          : studentList;

        const firstWithMarks = results.find(
          (r: any) => r.fullMarks !== null && r.fullMarks !== undefined,
        );
        const defaultFull =
          firstWithMarks?.fullMarks != null
            ? String(firstWithMarks.fullMarks)
            : "";
        const defaultPass =
          firstWithMarks?.passMarks != null
            ? String(firstWithMarks.passMarks)
            : "";
        if (cancelled) return;
        setMarksFullMarks(defaultFull);
        setMarksPassMarks(defaultPass);

        const fullNum = defaultFull ? Number(defaultFull) : null;
        const passNum = defaultPass ? Number(defaultPass) : null;
        const rows = eligibleStudents.map((student) => {
          const r = resultMap.get(student.id) ?? (student.profile?.id ? resultMap.get(student.profile.id) : undefined);
          return deriveResultRow(
            {
              studentId: r?.studentId ?? student.id,
              name: student.fullname,
              rollNo: student.profile?.rollNumber || "—",
              symbolNo: symbolMap.get(student.id) ?? null,
              marksObtained: r?.marksObtained ?? null,
              fullMarks: r?.fullMarks ?? fullNum,
              passMarks: r?.passMarks ?? passNum,
              theoryMarks: r?.theoryMarks ?? null,
              practicalMarks: r?.practicalMarks ?? null,
              grade: r?.grade ?? null,
              gradePoint: r?.gradePoint ?? null,
              attendanceStatus:
                r?.attendanceStatus ?? (r?.isAbsent ? "Absent" : null),
              passStatus: r?.passStatus ?? null,
              remarks: r?.remarks ?? null,
              isAbsent: r?.isAbsent ?? false,
            },
            gradingScale,
          );
        });
        if (!cancelled) setMarksRows(rows);
      } catch (err) {
        console.error("Load subject grid failed", err);
        toast.error("Failed to load students or results.");
        if (!cancelled) setMarksRows([]);
      } finally {
        if (!cancelled) setGridLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [currentStep, classParam, subjectParam, examId, classSections]);

  const updateMarksRow = (studentId: string, patch: Partial<ResultRow>) => {
    setMarksRows((prev) =>
      prev.map((row) =>
        row.studentId === studentId
          ? deriveResultRow({ ...row, ...patch }, gradingScale)
          : row,
      ),
    );
    setMarksDirty(true);
  };

  const applyBulk = (full: string, pass: string) => {
    const fullNum = full.trim().length > 0 ? Number(full) : null;
    const passNum = pass.trim().length > 0 ? Number(pass) : null;
    if (
      (fullNum !== null && Number.isNaN(fullNum)) ||
      (passNum !== null && Number.isNaN(passNum))
    )
      return;
    setMarksRows((prev) =>
      prev.map((row) =>
        deriveResultRow(
          { ...row, fullMarks: fullNum, passMarks: passNum },
          gradingScale,
        ),
      ),
    );
    setMarksDirty(true);
  };

  const saveMarks = async (opts: { publish: boolean }) => {
    if (!examId || !classParam || !subjectParam) return false;
    if (marksRows.length === 0) return false;
    const inheritedLimits = exam?.retakeOfId
      ? marksRows.find((row) => row.fullMarks != null)
      : undefined;
    const fullNum =
      marksFullMarks.trim().length > 0 ? Number(marksFullMarks) : null;
    const passNum =
      marksPassMarks.trim().length > 0 ? Number(marksPassMarks) : null;
    const effectiveFullNum = fullNum ?? inheritedLimits?.fullMarks ?? null;
    const effectivePassNum = passNum ?? inheritedLimits?.passMarks ?? null;
    if (effectiveFullNum === null) {
      toast.error("Enter full marks before saving.");
      return false;
    }
    if (effectivePassNum !== null && effectivePassNum > effectiveFullNum) {
      toast.error("Pass marks cannot exceed full marks.");
      return false;
    }
    const overLimit = marksRows.some((row) => {
      const total = (row.theoryMarks ?? 0) + (row.practicalMarks ?? 0);
      return total > (exam?.retakeOfId ? row.fullMarks ?? effectiveFullNum : effectiveFullNum);
    });
    if (overLimit) {
      toast.error("A student's total exceeds full marks.");
      return false;
    }
    try {
      setMarksSaving(true);
      await examApi.upsertResults(examId, {
        publish: opts.publish,
        results: marksRows.map((row) => ({
          studentId: row.studentId,
          classSectionId: classParam,
          subjectId: subjectParam,
          marksObtained: row.marksObtained ?? null,
          fullMarks: exam?.retakeOfId ? row.fullMarks ?? effectiveFullNum : effectiveFullNum,
          passMarks: exam?.retakeOfId ? row.passMarks ?? effectivePassNum : effectivePassNum,
          theoryMarks: row.theoryMarks ?? null,
          practicalMarks: row.practicalMarks ?? null,
          gradePoint: row.gradePoint ?? null,
          grade: row.grade ?? null,
          remarks: row.remarks ?? null,
          attendanceStatus: row.attendanceStatus ?? null,
          passStatus: row.passStatus ?? null,
          isAbsent: row.isAbsent,
        })),
      });
      setMarksLastSavedAt(new Date().toISOString());
      setMarksDirty(false);
      await Promise.all([
        refreshResultsIndex(),
        opts.publish ? refetchAssignments() : undefined,
      ]);
      toast.success(opts.publish ? "Marked as completed." : "Draft saved.");
      return true;
    } catch (err) {
      console.error("Save marks failed", err);
      toast.error(
        err instanceof Error && err.message
          ? err.message
          : "Failed to save marks.",
      );
      return false;
    } finally {
      setMarksSaving(false);
    }
  };

  // ── History dialog ──────────────────────────────────────────────────────────
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyVersions, setHistoryVersions] = useState<DraftVersion[]>([]);
  const [historyLogs, setHistoryLogs] = useState<AuditLog[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const openHistory = async () => {
    setHistoryOpen(true);
    setHistoryLoading(true);
    setHistoryVersions([]);
    setHistoryLogs([]);
    try {
      const [versionsRes, logsRes] = await Promise.all([
        examApi.listVersions(examId) as Promise<{
          items?: Array<{
            id: string;
            label: string;
            status: DraftVersion["status"];
            createdAt: string;
          }>;
        }>,
        examApi.listAuditLogs(examId) as Promise<{
          items?: Array<{
            id: string;
            action: string;
            actor: string;
            createdAt: string;
          }>;
        }>,
      ]);
      setHistoryVersions(
        (versionsRes.items ?? []).map((v) => ({
          id: v.id,
          label: v.label,
          status: v.status,
          createdAt: v.createdAt,
        })),
      );
      setHistoryLogs(
        (logsRes.items ?? []).map((log) => ({
          id: log.id,
          action: log.action,
          actor: log.actor,
          timestamp: log.createdAt,
        })),
      );
    } catch (err) {
      console.error("Load history failed", err);
      toast.error("Failed to load history.");
    } finally {
      setHistoryLoading(false);
    }
  };

  if (loading || referenceLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
      </div>
    );
  }

  if (error || !exam) {
    return (
      <div className="min-h-screen p-6">
        <Card className="mx-auto max-w-xl p-6 text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {error || "Exam not found."}
          </p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => router.push("/admin?view=exam_result_management")}
          >
            Back to Exams
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6 dark:bg-gray-900">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Breadcrumbs */}
        <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/admin?view=exam_result_management")}
            className="gap-2"
          >
            <Home className="h-4 w-4" />
            Exams
          </Button>
          <ChevronRight className="h-4 w-4 text-gray-400" />
          <span className="font-medium text-gray-900 dark:text-white">
            {exam.title}
          </span>
        </div>

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              {exam.title}
            </h2>
            <div className="mt-1 flex flex-wrap gap-2 text-xs text-gray-500">
              <Badge variant="outline">
                <Calendar className="h-3 w-3" />
                {exam.startDate.slice(0, 10)}
                {bsSuffix(exam.startDate)} → {exam.endDate.slice(0, 10)}
                {bsSuffix(exam.endDate)}
              </Badge>
              <Badge variant="outline">{exam.academicYear}</Badge>
              <Badge variant={exam.finalized ? "default" : "secondary"}>
                {exam.finalized ? "Finalized" : "Draft"}
              </Badge>
              {exam.isCompleted && <Badge variant="default">Completed</Badge>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={openHistory}>
              <ShieldCheck className="h-4 w-4" />
              Audit &amp; Versions
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push("/admin?view=exam_result_management")}
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          </div>
        </div>

        {/* Stepper */}
        <Card className="p-5">
          <ExamFlowStepper
            current={currentStep}
            unlocked={unlocked}
            completed={completed}
            onSelect={setStep}
          />
        </Card>

        {/* Step body */}
        {currentStep === "schedule" && (
          <Card className="space-y-5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Create Schedule
                </h3>
                <p className="text-sm text-gray-500">
                  Pick a subject for every class &amp; day. Mark a cell as
                  Holiday to leave it blank.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                {saving && (
                  <span className="inline-flex items-center gap-1">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Saving…
                  </span>
                )}
                {!saving && dirty && <span>Unsaved changes</span>}
                {!saving && !dirty && lastSavedAt && (
                  <span>Saved {formatLongDate(lastSavedAt)}</span>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={saveDraft}
                  disabled={saving || !dirty}
                >
                  <Save className="h-4 w-4" />
                  Save Draft
                </Button>
                <Button
                  size="sm"
                  onClick={() => setStep("finalize")}
                  disabled={classSectionIds.length === 0}
                >
                  Next: Finalize
                </Button>
              </div>
            </div>

            <ExamDetailsStep
              title={title}
              onTitleChange={setTitle}
              academicYearId={academicYearId}
              onAcademicYearChange={handleAcademicYearPick}
              academicYears={academicYears}
              examType={examType}
              onExamTypeChange={setExamType}
              startDate={startDate}
              onStartDateChange={setStartDate}
              endDate={endDate}
              onEndDateChange={setEndDate}
              description={description}
              onDescriptionChange={setDescription}
              classSections={classSections}
              selectedClassSectionIds={classSectionIds}
              onClassSectionIdsChange={setClassSectionIds}
              lastSavedAt={lastSavedAt}
            />

            {classSectionIds.length > 0 && scheduleDates.length > 0 && (
              <ScheduleBuilderStep
                scheduleDates={scheduleDates}
                selectedClasses={selectedClasses}
                subjects={subjects}
                schedule={schedule}
                onCellChange={handleCellChange}
                conflictSummary={conflictSummary}
                missingCount={missingCount}
                classSections={classSections}
                onPrintClass={handlePrintClass}
              />
            )}
          </Card>
        )}

        {currentStep === "finalize" && exam?.finalized && classSections.length > 0 && (
          <AdmitCardPanel
            examId={examId}
            examTitle={title}
            classSections={classSections}
            schoolBrand={schoolBrand}
          />
        )}

        {currentStep === "finalize" && (
          <FinalizePanel
            finalized={exam.finalized}
            finalizedAt={exam.finalizedAt}
            allowEditsAfterFinalize={allowEditsAfterFinalize}
            onAllowEditsChange={setAllowEditsAfterFinalize}
            saving={saving}
            missingCount={missingCount}
            conflictCount={conflictSummary.conflictRows.length}
            scheduleDays={scheduleDates.length}
            classCount={classSectionIds.length}
            startDate={startDate}
            endDate={endDate}
            onFinalize={finalize}
            onContinue={() => setStep("marks")}
            onPrintSchedule={() => {
              const esc = (s: string) =>
                s
                  .replace(/&/g, "&amp;")
                  .replace(/</g, "&lt;")
                  .replace(/>/g, "&gt;");
              const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
              const headerCols = scheduleDates
                .map(
                  (d) =>
                    `<th>${esc(new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" }) + bsSuffix(d))}</th>`,
                )
                .join("");
              const bodyRows = selectedClasses
                .map((cls) => {
                  const cells = scheduleDates
                    .map((d) => {
                      const sid = schedule[cls.id]?.[d] ?? "";
                      const label = isHoliday(sid)
                        ? "Holiday"
                        : (subjectMap.get(sid) ?? "");
                      const isHol = label === "Holiday";
                      return `<td style="${isHol ? "color:#64748b;font-style:italic;" : ""}">${esc(label)}</td>`;
                    })
                    .join("");
                  const showSection = !isDuplicateSection(cls.className, cls.sectionName);
                  return `<tr><td><b>${esc(cls.className)}</b>${showSection ? `<br/><span style="font-size:10px;color:#64748b;">Section ${esc(cls.sectionName)}</span>` : ""}</td>${cells}</tr>`;
                })
                .join("");
              const win = window.open("", "_blank");
              if (!win) return;
              win.document.write(`
                <html><head><title>${esc(exam.title)} — Schedule</title>
                <style>
                  *{box-sizing:border-box;}
                  body{font-family:Inter,Arial,sans-serif;padding:12mm;color:#0f172a;}
                  h1{font-size:18px;font-weight:700;margin:0 0 4px;}
                  .meta{font-size:11px;color:#475569;margin-bottom:12px;}
                  table{width:100%;border-collapse:collapse;font-size:11px;}
                  th,td{border:1px solid #e2e8f0;padding:6px 8px;text-align:left;white-space:nowrap;}
                  th{background:#f8fafc;font-weight:600;}
                  @page{size:A4 landscape;margin:0;}
                </style></head>
                <body>
                  <h1>${esc(exam.title)}</h1>
                  <div class="meta">${esc(exam.academicYear)} &nbsp;•&nbsp; ${esc(startDate)}${esc(bsSuffix(startDate))} → ${esc(endDate)}${esc(bsSuffix(endDate))}</div>
                  <table><thead><tr><th>Class / Section</th>${headerCols}</tr></thead><tbody>${bodyRows}</tbody></table>
                </body></html>
              `);
              win.document.close();
              const trigger = () => {
                win.focus();
                win.print();
              };
              win.onload = trigger;
              setTimeout(trigger, 600);
            }}
          />
        )}

        {currentStep === "marks" && (
          <>
            {!exam.isCompleted && (
              <Card className="flex flex-wrap items-center justify-between gap-3 border-dashed p-4 text-sm">
                <span className="text-gray-600 dark:text-gray-400">
                  Mark the exam completed once everyone has finished sitting for
                  it — this unlocks marks entry for assistants too.
                </span>
                <Button
                  size="sm"
                  onClick={async () => {
                    const ok = await markCompleted();
                    if (ok) await refresh();
                  }}
                >
                  Mark Exam Completed
                </Button>
              </Card>
            )}
            <MarksEntryPanel
              exam={
                exam
                  ? {
                      id: exam.id,
                      title: exam.title,
                      academicYear: exam.academicYear,
                      retakeOfId: exam.retakeOfId,
                    }
                  : null
              }
              marksLimitsLocked={Boolean(exam?.retakeOfId)}
              loading={false}
              classSections={classSections}
              subjects={subjects}
              classIds={marksEntryClassIds}
              pairs={marksEntryPairs}
              subjectStats={subjectStats}
              classRosterCounts={classRosterCounts}
              classId={classParam}
              subjectId={subjectParam}
              subjectIdsForClass={marksEntrySubjectIdsForClass}
              onClose={() => setStep("schedule")}
              onPickClass={(id) =>
                updateParams({
                  [CLASS_PARAM_KEY]: id,
                  [SUBJECT_PARAM_KEY]: null,
                })
              }
              onBackToClasses={() =>
                updateParams({
                  [CLASS_PARAM_KEY]: null,
                  [SUBJECT_PARAM_KEY]: null,
                })
              }
              onPickSubject={(classSectionId, subjectId) =>
                updateParams({
                  [CLASS_PARAM_KEY]: classSectionId,
                  [SUBJECT_PARAM_KEY]: subjectId,
                })
              }
              onBackToSubjects={() =>
                updateParams({ [SUBJECT_PARAM_KEY]: null })
              }
              gridLoading={gridLoading}
              rows={marksRows}
              fullMarks={marksFullMarks}
              passMarks={marksPassMarks}
              onFullMarksChange={(v) => {
                setMarksFullMarks(v);
                applyBulk(v, marksPassMarks);
              }}
              onPassMarksChange={(v) => {
                setMarksPassMarks(v);
                applyBulk(marksFullMarks, v);
              }}
              onUpdateRow={updateMarksRow}
              dirty={marksDirty}
              saving={marksSaving}
              lastSavedAt={marksLastSavedAt}
              onSaveDraft={() => saveMarks({ publish: false })}
              onMarkCompleted={() => setConfirmCompleteOpen(true)}
              onOpenHistory={openHistory}
              isLocked={isSubjectLocked}
              canUnlock={canUnlock}
              onUnlock={() => setConfirmUnlockOpen(true)}
              unlocking={unlocking}
              assignments={assignmentsByPair}
              canAssign={canAssign}
              onSendPairs={setSendPairs}
              onReturnAssignment={returnAssignment.mutate}
              returning={returnAssignment.isPending}
            />
            {sendPairs && (
              <SendMarksEntryDialog
                examId={examId}
                pairs={sendPairs}
                classSections={classSections}
                subjects={subjects}
                byPair={assignmentsByPair}
                teacherOptions={teacherOptions}
                onClose={closeSendDialog}
              />
            )}
          </>
        )}

        {currentStep === "publish" && (
          <PublishPanel
            exam={{
              id: exam.id,
              title: exam.title,
              academicYear: exam.academicYear,
              startDate: exam.startDate,
              endDate: exam.endDate,
              isCompleted: exam.isCompleted,
              resultsPublishedAt: exam.resultsPublishedAt,
              retakeOfId: exam.retakeOfId,
              schedules: exam.schedules,
            }}
            classSections={classSections}
            subjects={subjects}
            gradingScale={gradingScale}
            canPublish={
              canUnlock /* same permission set: manage/review/publish */
            }
            onPublished={() => {
              void refresh();
            }}
          />
        )}

        {currentStep === "done" && (
          <Card className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              All set
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              This exam is published. You can revisit any step via the stepper
              above; the schedule is read-only unless edits-after-finalize is
              on.
            </p>
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => router.push("/admin?view=exam_result_management")}
            >
              Back to Exams
            </Button>
          </Card>
        )}
      </div>

      {/* Confirm unlock */}
      <AlertDialog open={confirmUnlockOpen} onOpenChange={setConfirmUnlockOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Unlock these marks for editing?</AlertDialogTitle>
            <AlertDialogDescription>
              The previous &quot;Mark as Completed&quot; status will be cleared
              so a teacher can re-edit. If a teacher is assigned, the form goes
              back to them as a draft. Your name and the unlock event will be
              recorded in the audit log.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button onClick={handleUnlock} disabled={unlocking}>
              {unlocking && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm Unlock
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirm complete (per-subject mark as complete) */}
      <AlertDialog
        open={confirmCompleteOpen}
        onOpenChange={setConfirmCompleteOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark these marks as completed?</AlertDialogTitle>
            <AlertDialogDescription>
              Once marked completed, this subject is locked from further edits
              unless reopened. A version snapshot will be created with your name
              attached.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button
              onClick={async () => {
                const ok = await saveMarks({ publish: true });
                if (ok) setConfirmCompleteOpen(false);
              }}
            >
              Confirm
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* History */}
      <AlertDialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <AlertDialogContent className="max-w-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Audit &amp; Versions</AlertDialogTitle>
            <AlertDialogDescription>
              Saved versions and audit trail for this exam.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {historyLoading ? (
            <div className="flex items-center gap-2 py-6 text-sm text-gray-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading…
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Versions
                </p>
                {historyVersions.length === 0 ? (
                  <p className="text-xs text-gray-500">No versions yet.</p>
                ) : (
                  <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                    {historyVersions.map((v) => (
                      <div
                        key={v.id}
                        className="rounded-md border border-gray-200 px-3 py-2 text-xs dark:border-gray-700"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-gray-900 dark:text-white">
                            {v.label}
                          </p>
                          <Badge
                            variant={
                              v.status === "Finalized" ? "default" : "secondary"
                            }
                          >
                            {v.status}
                          </Badge>
                        </div>
                        <p className="mt-1 text-gray-500">
                          {formatLongDate(v.createdAt)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Audit log
                </p>
                {historyLogs.length === 0 ? (
                  <p className="text-xs text-gray-500">No audit entries yet.</p>
                ) : (
                  <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                    {historyLogs.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-md border border-gray-200 px-3 py-2 text-xs dark:border-gray-700"
                      >
                        <p className="font-semibold text-gray-900 dark:text-white">
                          {log.action}
                        </p>
                        <p className="mt-1 text-gray-500">
                          {log.actor} • {formatLongDate(log.timestamp)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Close</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {examRoutineData && (
        <PrintPreviewDialog
          open={printOpen}
          onOpenChange={setPrintOpen}
          kind="examRoutine"
          data={examRoutineData}
        />
      )}
    </div>
  );
}
