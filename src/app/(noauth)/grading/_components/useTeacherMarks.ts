"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { loadMarksRoster } from "@/service/student-records/marks-roster";
import { examApi } from "@/service/exam/api";
import type { MyAssignment } from "@/service/exam/api";
import { useGradingScale } from "@/hooks/useGradingScale";
import { useUpsertExamResults, useUpdateAssignmentStatus } from "@/hooks/useExam";
import {
  computeGrade,
  type GradingBand,
} from "@/app/admin/_components/exam/utils";

export type MarksRow = {
  studentId: string;
  name: string;
  rollNo: string;
  symbolNo: string | null;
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

/**
 * Re-derives the computed columns (total, grade, GPA, pass/fail) whenever a
 * teacher edits a row — mirrors the admin marks panel so both surfaces grade
 * marks identically.
 */
function deriveRow(
  row: MarksRow,
  scale?: readonly GradingBand[] | null
): MarksRow {
  const hasBreakdown = row.theoryMarks !== null || row.practicalMarks !== null;
  const breakdownTotal = (row.theoryMarks ?? 0) + (row.practicalMarks ?? 0);
  const totalMarks = hasBreakdown ? breakdownTotal : row.marksObtained;
  const computed = computeGrade(totalMarks, row.fullMarks, scale);
  const passStatus = row.isAbsent
    ? "Absent"
    : totalMarks === null
      ? null
      : row.passMarks !== null
      ? totalMarks >= row.passMarks
        ? "Pass"
        : "Fail"
      : null;
  return {
    ...row,
    marksObtained: hasBreakdown ? breakdownTotal : row.marksObtained,
    grade: row.isAbsent ? null : (computed.grade ?? row.grade),
    gradePoint: row.isAbsent ? null : (computed.gradePoint ?? row.gradePoint),
    passStatus,
    attendanceStatus: row.isAbsent
      ? "Absent"
      : (row.attendanceStatus ?? "Present"),
  };
}

export function useTeacherMarks(assignment: MyAssignment | null) {
  const { scale } = useGradingScale();
  const upsert = useUpsertExamResults();
  const updateStatus = useUpdateAssignmentStatus();

  const [rows, setRows] = useState<MarksRow[]>([]);
  const [fullMarks, setFullMarks] = useState("");
  const [passMarks, setPassMarks] = useState("");
  const [loading, setLoading] = useState(false);
  const [symbolNumbersUnavailable, setSymbolNumbersUnavailable] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  // Teachers edit only while the assignment is a Draft and the exam accepts
  // entry; once submitted it stays read-only until a coordinator sends it back.
  const locked = useMemo(() => {
    if (!assignment || assignment.status !== "Draft") return true;
    const exam = assignment.exam;
    return !!exam && !exam.resultEntryEnabled && !exam.isCompleted;
  }, [assignment]);

  // Load roster + existing results when the assignment changes.
  useEffect(() => {
    if (!assignment) {
      setRows([]);
      setSymbolNumbersUnavailable(false);
      return;
    }
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setSymbolNumbersUnavailable(false);
      setDirty(false);
      setLastSavedAt(null);
      try {
        const [studentList, resultRes, symbolMap] = await Promise.all([
          loadMarksRoster({
            classId: assignment.classSectionId,
            subjectId: assignment.subjectId,
            parentClassId: assignment.classSection?.parentClassId,
          }),
          examApi.listResults(assignment.examId, {
            classSectionId: assignment.classSectionId,
            subjectId: assignment.subjectId,
          }),
          (async (): Promise<Map<string, string> | null> => {
            // Teachers can read issued numbers; generation requires admin permission.
            try {
              const list = await examApi.listSymbolNumbers(
                assignment.examId,
                assignment.classSectionId,
              );
              const map = new Map<string, string>();
              list.forEach((s) => map.set(s.studentId, s.symbolNo));
              return map;
            } catch (err) {
              console.error("Symbol number fetch failed", err);
              return null;
            }
          })(),
        ]);

        const results = resultRes.items ?? [];
        const resultMap = new Map<string, any>();
        results.forEach((r: any) => resultMap.set(r.studentId, r));
        const eligibleStudents = assignment.exam?.retakeOfId
          ? studentList.filter((student) => resultMap.has(student.id) || (student.profile?.id ? resultMap.has(student.profile.id) : false))
          : studentList;

        const firstWithMarks = results.find(
          (r: any) => r.fullMarks !== null && r.fullMarks !== undefined
        );
        const defaultFull =
          firstWithMarks?.fullMarks != null
            ? String(firstWithMarks.fullMarks)
            : "";
        const defaultPass =
          firstWithMarks?.passMarks != null
            ? String(firstWithMarks.passMarks)
            : "";
        const fullNum = defaultFull ? Number(defaultFull) : null;
        const passNum = defaultPass ? Number(defaultPass) : null;

        const nextRows = eligibleStudents.map((student) => {
          const r = resultMap.get(student.id) ?? (student.profile?.id ? resultMap.get(student.profile.id) : undefined);
          return deriveRow(
            {
              studentId: r?.studentId ?? student.id,
              name: student.fullname,
              rollNo: student.profile?.rollNumber || "—",
              symbolNo: symbolMap?.get(student.id) ?? null,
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
            scale
          );
        });

        if (cancelled) return;
        setSymbolNumbersUnavailable(symbolMap === null);
        setFullMarks(defaultFull);
        setPassMarks(defaultPass);
        setRows(nextRows);
      } catch (err) {
        if (cancelled) return;
        console.error("Load marks grid failed", err);
        toast.error("Failed to load students or results.");
        setRows([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
    // scale intentionally excluded: re-deriving on a scale fetch would reset edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assignment]);

  const updateRow = useCallback(
    (studentId: string, patch: Partial<MarksRow>) => {
      setRows((prev) =>
        prev.map((row) =>
          row.studentId === studentId
            ? deriveRow({ ...row, ...patch }, scale)
            : row
        )
      );
      setDirty(true);
    },
    [scale]
  );

  const applyBulkMarks = useCallback(
    (full: string, pass: string) => {
      const fullNum = full.trim().length > 0 ? Number(full) : null;
      const passNum = pass.trim().length > 0 ? Number(pass) : null;
      if (
        (fullNum !== null && Number.isNaN(fullNum)) ||
        (passNum !== null && Number.isNaN(passNum))
      ) {
        return;
      }
      setRows((prev) =>
        prev.map((row) =>
          deriveRow({ ...row, fullMarks: fullNum, passMarks: passNum }, scale)
        )
      );
      setDirty(true);
    },
    [scale]
  );

  const onFullMarksChange = useCallback(
    (v: string) => {
      setFullMarks(v);
      applyBulkMarks(v, passMarks);
    },
    [applyBulkMarks, passMarks]
  );

  const onPassMarksChange = useCallback(
    (v: string) => {
      setPassMarks(v);
      applyBulkMarks(fullMarks, v);
    },
    [applyBulkMarks, fullMarks]
  );

  const validate = useCallback((): number | null => {
    if (!assignment || rows.length === 0) return null;
    const inheritedLimits = assignment.exam?.retakeOfId
      ? rows.find((row) => row.fullMarks != null)
      : undefined;
    const fullNum = fullMarks.trim().length > 0
      ? Number(fullMarks)
      : inheritedLimits?.fullMarks ?? null;
    const passNum = passMarks.trim().length > 0
      ? Number(passMarks)
      : inheritedLimits?.passMarks ?? null;
    if (fullNum === null || Number.isNaN(fullNum)) {
      toast.error("Enter full marks before saving.");
      return null;
    }
    if (passNum !== null && passNum > fullNum) {
      toast.error("Pass marks cannot exceed full marks.");
      return null;
    }
    const overLimit = rows.some((row) => {
      const total = (row.theoryMarks ?? 0) + (row.practicalMarks ?? 0);
      return total > fullNum;
    });
    if (overLimit) {
      toast.error("A student's total exceeds full marks.");
      return null;
    }
    return fullNum;
  }, [assignment, rows, fullMarks, passMarks]);

  const saveDraft = useCallback(
    async (opts?: { silent?: boolean }): Promise<boolean> => {
    if (!assignment) return false;
    const fullNum = validate();
    if (fullNum === null) return false;
    const passNum = passMarks.trim().length > 0 ? Number(passMarks) : null;
    try {
      await upsert.mutateAsync({
        examId: assignment.examId,
        data: {
          publish: false,
          results: rows.map((row) => ({
            studentId: row.studentId,
            classSectionId: assignment.classSectionId,
            subjectId: assignment.subjectId,
            marksObtained: row.marksObtained ?? null,
            fullMarks: assignment.exam?.retakeOfId ? row.fullMarks ?? fullNum : fullNum,
            passMarks: assignment.exam?.retakeOfId ? row.passMarks ?? passNum : passNum,
            theoryMarks: row.theoryMarks ?? null,
            practicalMarks: row.practicalMarks ?? null,
            gradePoint: row.gradePoint ?? null,
            grade: row.grade ?? null,
            remarks: row.remarks ?? null,
            attendanceStatus: row.attendanceStatus ?? null,
            passStatus: row.passStatus ?? null,
            isAbsent: row.isAbsent,
          })),
        },
      });
      setLastSavedAt(new Date().toISOString());
      setDirty(false);
      if (!opts?.silent) toast.success("Draft saved.");
      return true;
    } catch (err) {
      console.error("Save draft failed", err);
      toast.error(
        err instanceof Error && err.message ? err.message : "Failed to save."
      );
      return false;
    }
    },
    [assignment, rows, passMarks, upsert, validate]
  );

  const submitForReview = useCallback(async (): Promise<boolean> => {
    if (!assignment) return false;
    // Persist the latest edits first, then flip the assignment to PendingReview.
    const saved = await saveDraft({ silent: true });
    if (!saved) return false;
    try {
      await updateStatus.mutateAsync({
        examId: assignment.examId,
        assignmentId: assignment.id,
        data: { status: "PendingReview" },
      });
      return true;
    } catch {
      return false;
    }
  }, [assignment, saveDraft, updateStatus]);

  return {
    rows,
    fullMarks,
    passMarks,
    loading,
    symbolNumbersUnavailable,
    dirty,
    locked,
    lastSavedAt,
    saving: upsert.isPending,
    submitting: updateStatus.isPending,
    onFullMarksChange,
    onPassMarksChange,
    updateRow,
    saveDraft,
    submitForReview,
  };
}
