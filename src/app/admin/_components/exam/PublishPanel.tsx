"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  FileText,
  Loader2,
  Lock,
  Printer,
  Table2,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { accountingApi } from "@/service/accounting/api";
import { examApi } from "@/service/exam/api";
import { studentRecordsApi } from "@/service/student-records/api";
import type {
  StudentRecordListItem,
} from "@/service/student-records/api";
import { computeGrade, formatLongDate } from "./utils";
import { isHoliday } from "./constants";
import type { GradingBand } from "./constants";
import type { ClassSection, Subject } from "./types";
import { PrintPreviewDialog } from "@/components/printing/PrintPreviewDialog";
import { GradesheetExportDialog } from "@/components/printing/GradesheetExportDialog";
import { mapPublishReportsToBatchData, mapSchoolProfileToBrand, mapStudentExamEntryToReportCardData } from "@/lib/printing/mappers/report-card";
import type { ReportCardBatchData, ReportCardData } from "@/lib/printing/types";
import { mapPublishReportsToGradesheetData } from "@/lib/printing/mappers/gradesheet";
import { formatClassLabel } from "@/lib/class-label";
import { RecheckMarksPanel } from "./RecheckMarksPanel";
import { RetakePanel } from "./RetakePanel";

type ResultRow = {
  studentId: string;
  classSectionId: string;
  subjectId: string;
  marksObtained: number | null;
  fullMarks: number | null;
  passMarks: number | null;
  theoryMarks: number | null;
  practicalMarks: number | null;
  grade: string | null;
  gradePoint: number | null;
  passStatus: string | null;
  isAbsent: boolean;
  publishedAt: string | null;
};

type ExamLite = {
  id: string;
  title: string;
  academicYear: string;
  startDate: string;
  endDate: string;
  isCompleted: boolean;
  resultsPublishedAt?: string | null;
  retakeOfId?: string | null;
  schedules?: Array<{
    classSectionId: string;
    examDate: string;
    subjectId: string | null;
  }>;
};

type Props = {
  exam: ExamLite;
  classSections: ClassSection[];
  subjects: Subject[];
  gradingScale: readonly GradingBand[];
  canPublish: boolean;
  onPublished: () => void; // page refresh hook after publish
};



export function PublishPanel({
  exam,
  classSections,
  subjects,
  gradingScale,
  canPublish,
  onPublished,
}: Props) {
  // ── School profile (for PDF/print header) ─────────────────────────────────
  const { data: schoolProfile } = useQuery({
    queryKey: ["school-profile", "publish-panel"],
    queryFn: () => accountingApi.getSchoolProfile(),
    staleTime: 5 * 60 * 1000,
  });

  // ── Full results for this exam ────────────────────────────────────────────
  const {
    data: resultsRes,
    isLoading: resultsLoading,
    refetch: refetchResults,
  } = useQuery({
    queryKey: ["exam-results", exam.id, "publish-panel"],
    queryFn: () => examApi.listResults(exam.id),
    refetchOnWindowFocus: false,
  });
  const allResults: ResultRow[] = useMemo(
    () => (resultsRes?.items ?? []) as ResultRow[],
    [resultsRes],
  );

  // ── Schedule pairs (class, subject) ───────────────────────────────────────
  const pairs = useMemo(() => {
    const seen = new Set<string>();
    const out: Array<{ classSectionId: string; subjectId: string }> = [];
    (exam.schedules ?? []).forEach((s) => {
      if (!s.subjectId || isHoliday(s.subjectId)) return;
      const key = `${s.classSectionId}-${s.subjectId}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push({ classSectionId: s.classSectionId, subjectId: s.subjectId });
      }
    });
    return out;
  }, [exam.schedules]);

  const allClassIds = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    pairs.forEach((p) => {
      if (!seen.has(p.classSectionId)) {
        seen.add(p.classSectionId);
        out.push(p.classSectionId);
      }
    });
    return out;
  }, [pairs]);

  const [activeClassId, setActiveClassId] = useState<string>("");
  useEffect(() => {
    if (!activeClassId && allClassIds.length > 0) {
      setActiveClassId(allClassIds[0]);
    }
  }, [allClassIds, activeClassId]);

  const subjectsForActiveClass = useMemo(
    () =>
      pairs
        .filter((p) => p.classSectionId === activeClassId)
        .map((p) => p.subjectId),
    [pairs, activeClassId],
  );

  // ── Roster fetch for the active class ─────────────────────────────────────
  const { data: rosterRes, isLoading: rosterLoading } = useQuery({
    queryKey: ["class-roster", activeClassId, "publish-panel", "classRoll"],
    queryFn: async () => {
      if (!activeClassId) return null;
      const cs = classSections.find((c) => c.id === activeClassId);
      let r = await studentRecordsApi.getAll({ sortBy: "classRoll",
        classId: activeClassId,
        limit: 100,
        status: "active",
      });
      if (r.items.length === 0 && cs?.parentClassId) {
        r = await studentRecordsApi.getAll({ sortBy: "classRoll",
          classId: cs.parentClassId,
          limit: 100,
          status: "active",
        });
      }
      return r;
    },
    enabled: Boolean(activeClassId),
    staleTime: 60 * 1000,
  });
  const roster: StudentRecordListItem[] = useMemo(
    () => rosterRes?.items ?? [],
    [rosterRes],
  );

  // ── Build per-student roster rows for the active class ────────────────────
  type StudentReport = {
    student: StudentRecordListItem;
    perSubject: Record<
      string,
      { result: ResultRow | null; grade: string | null }
    >;
    totalObtained: number;
    totalFull: number;
    gpa: number;
    overallGrade: string | null;
    passFail: "Pass" | "Fail" | "Absent" | "Incomplete";
    rank: number;
  };

  const reports: StudentReport[] = useMemo(() => {
    if (!activeClassId) return [];
    const resultsByStudent = new Map<string, ResultRow[]>();
    allResults
      .filter((r) => r.classSectionId === activeClassId)
      .forEach((r) => {
        const list = resultsByStudent.get(r.studentId) ?? [];
        list.push(r);
        resultsByStudent.set(r.studentId, list);
      });

    const built = roster.map((student) => {
      const rows = resultsByStudent.get(student.id) ?? [];
      const perSubject: StudentReport["perSubject"] = {};
      let totalObtained = 0;
      let totalFull = 0;
      let gpaSum = 0;
      let gpaCount = 0;
      let anyAbsent = false;
      let anyFail = false;
      let allEnteredForSubjects = true;

      const expectedSubjects = exam.retakeOfId
        ? [...new Set(rows.map((row) => row.subjectId))]
        : subjectsForActiveClass;
      expectedSubjects.forEach((sid) => {
        const r = rows.find((row) => row.subjectId === sid) ?? null;
        if (!r) {
          allEnteredForSubjects = false;
          perSubject[sid] = { result: null, grade: null };
          return;
        }
        const hasMarks = r.marksObtained != null || r.theoryMarks != null || r.practicalMarks != null;
        if (!r.isAbsent && !hasMarks) allEnteredForSubjects = false;
        const obtained = hasMarks
          ? r.marksObtained ?? ((r.theoryMarks ?? 0) + (r.practicalMarks ?? 0))
          : null;
        const computed = computeGrade(
          r.isAbsent ? null : obtained,
          r.fullMarks,
          gradingScale,
        );
        perSubject[sid] = { result: r, grade: computed.grade };
        if (r.isAbsent) {
          anyAbsent = true;
        } else if (r.fullMarks !== null) {
          if (hasMarks) totalObtained += obtained ?? 0;
          totalFull += r.fullMarks;
          if (computed.gradePoint !== null) {
            gpaSum += computed.gradePoint;
            gpaCount += 1;
          }
          if (
            r.passMarks !== null &&
            hasMarks && (obtained ?? 0) < r.passMarks
          ) {
            anyFail = true;
          }
        }
      });

      const gpa = gpaCount > 0 ? gpaSum / gpaCount : 0;
      const overallPercent =
        totalFull > 0 ? (totalObtained / totalFull) * 100 : 0;
      const overall = computeGrade(totalObtained, totalFull, gradingScale);
      const passFail: StudentReport["passFail"] = anyAbsent
        ? "Absent"
        : !allEnteredForSubjects
          ? "Incomplete"
          : anyFail
            ? "Fail"
            : "Pass";

      return {
        student,
        perSubject,
        totalObtained,
        totalFull,
        gpa,
        overallGrade: overall.grade,
        passFail,
        rank: 0,
        overallPercent,
      } as StudentReport & { overallPercent: number };
    });

    // Rank Pass students by totalObtained (descending).
    const ranked = [...built]
      .filter((b) => b.passFail === "Pass")
      .sort((a, b) => b.totalObtained - a.totalObtained);
    let lastTotal: number | null = null;
    let lastRank = 0;
    ranked.forEach((r, idx) => {
      if (lastTotal !== null && r.totalObtained === lastTotal) {
        r.rank = lastRank; // tie
      } else {
        lastRank = idx + 1;
        r.rank = lastRank;
        lastTotal = r.totalObtained;
      }
    });
    return built;
  }, [allResults, roster, subjectsForActiveClass, activeClassId, gradingScale]);

  // ── Publish eligibility & action ──────────────────────────────────────────
  const requiredPairs = pairs.length;
  const enteredPairs = useMemo(() => {
    const have = new Set<string>();
    allResults.forEach((r) =>
      have.add(`${r.classSectionId}-${r.subjectId}`),
    );
    return pairs.filter((p) =>
      have.has(`${p.classSectionId}-${p.subjectId}`),
    ).length;
  }, [allResults, pairs]);
  const allPairsEntered = requiredPairs > 0 && enteredPairs === requiredPairs;
  const alreadyPublished = !!exam.resultsPublishedAt;

  const [publishing, setPublishing] = useState(false);
  const findSubject = (id: string) => subjects.find((s) => s.id === id);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [recheckOpen, setRecheckOpen] = useState(false);
  const [bestScoresOpen, setBestScoresOpen] = useState(false);
  const [bestScoreSearch, setBestScoreSearch] = useState("");
  const [bestPrintOpen, setBestPrintOpen] = useState(false);
  const bestScoresQuery = useQuery({ queryKey: ["exam-best-results", exam.id], queryFn: () => examApi.getBestResults(exam.id), enabled: bestScoresOpen || Boolean(exam.retakeOfId) });
  const bestScoreStudentIds = useMemo(() => [...new Set((bestScoresQuery.data?.results ?? []).map((row) => row.studentId))], [bestScoresQuery.data]);
  const bestScoreStudentsQuery = useQuery({
    queryKey: ["exam-best-result-students", bestScoreStudentIds],
    queryFn: () => Promise.all(bestScoreStudentIds.map(async (id) => {
      try { return await studentRecordsApi.getById(id); } catch { return null; }
    })),
    enabled: (bestScoresOpen || Boolean(exam.retakeOfId)) && bestScoreStudentIds.length > 0,
  });
  const bestScoreStudentNames = useMemo(() => {
    const names = new Map<string, string>();
    (bestScoreStudentsQuery.data ?? []).forEach((record) => {
      if (!record) return;
      names.set(record.student.id, record.student.fullname);
      if (record.profile?.id) names.set(record.profile.id, record.student.fullname);
    });
    return names;
  }, [bestScoreStudentsQuery.data]);
  const filteredBestScores = useMemo(() => {
    const query = bestScoreSearch.trim().toLocaleLowerCase();
    return (bestScoresQuery.data?.results ?? []).filter((row) => !query ||
      row.studentId.toLocaleLowerCase().includes(query) ||
      (bestScoreStudentNames.get(row.studentId) ?? "").toLocaleLowerCase().includes(query));
  }, [bestScoresQuery.data, bestScoreSearch, bestScoreStudentNames]);
  const finalBestMarksheet = useMemo<ReportCardBatchData | null>(() => {
    const results = bestScoresQuery.data?.results ?? [];
    if (!results.length) return null;
    const byStudent = new Map<string, typeof results>();
    results.forEach((row) => byStudent.set(row.studentId, [...(byStudent.get(row.studentId) ?? []), row]));
    const cards: ReportCardData[] = [...byStudent.entries()].flatMap(([studentId, rows]) => {
      const studentRecord = (bestScoreStudentsQuery.data ?? []).find((record) => record?.student.id === studentId || record?.profile?.id === studentId);
      const fullname = studentRecord?.student.fullname ?? bestScoreStudentNames.get(studentId) ?? studentId;
      const subjectsForStudent = rows.map((row) => ({
        id: row.subjectId,
        name: findSubject(row.subjectId)?.name ?? row.subjectId,
        code: findSubject(row.subjectId)?.code ?? null,
        fullMarks: row.fullMarks,
        passMarks: row.passMarks,
        theoryMarks: row.theoryMarks,
        practicalMarks: row.practicalMarks,
        obtained: row.isAbsent ? null : row.marksObtained ?? ((row.theoryMarks ?? 0) + (row.practicalMarks ?? 0)),
        grade: row.grade,
        gradePoint: row.gradePoint,
        passStatus: row.passStatus,
        isAbsent: row.isAbsent,
        remarks: (row as typeof row & { attempt?: { title: string } }).attempt?.title ? `Best mark from ${(row as typeof row & { attempt?: { title: string } }).attempt?.title}` : null,
      }));
      const obtained = subjectsForStudent.reduce((sum, subject) => sum + (subject.obtained ?? 0), 0);
      const full = subjectsForStudent.reduce((sum, subject) => sum + (subject.fullMarks ?? 0), 0);
      const classSection = classSections.find((c) => c.id === rows[0]?.classSectionId);
      const classLabel = classSection?.className ?? studentRecord?.profile?.class?.name ?? "—";
      const card: ReportCardData = {
        school: mapSchoolProfileToBrand(schoolProfile as Parameters<typeof mapSchoolProfileToBrand>[0]),
        student: { fullname, admissionNumber: studentRecord?.profile?.admissionNumber ?? null, rollNumber: studentRecord?.profile?.rollNumber ?? null, photoUrl: studentRecord?.profile?.photoUrl ?? null, classLabel, sectionLabel: classSection?.sectionName ?? studentRecord?.profile?.section?.name ?? null, academicYear: exam.academicYear },
        examTitle: `Final Best Marks - ${exam.title}`,
        academicYear: exam.academicYear,
        classLabel,
        subjects: subjectsForStudent,
        totalObtained: obtained,
        totalFull: full,
        percentage: full ? Math.round((obtained / full) * 1000) / 10 : null,
        gpa: null,
        overallGrade: null,
        result: subjectsForStudent.every((s) => s.passStatus?.toLowerCase() !== "fail") ? "Pass" : "Fail",
        rank: null,
        generatedOn: new Date().toISOString().slice(0, 10),
      };
      return [card];
    });
    return { school: mapSchoolProfileToBrand(schoolProfile as Parameters<typeof mapSchoolProfileToBrand>[0]), examTitle: `Final Best Marks - ${exam.title}`, academicYear: exam.academicYear, classLabel: "All classes", generatedOn: new Date().toISOString().slice(0, 10), cards };
  }, [bestScoresQuery.data, bestScoreStudentsQuery.data, bestScoreStudentNames, classSections, subjects, schoolProfile, exam.title, exam.academicYear]);

  const handlePublish = async () => {
    setPublishing(true);
    try {
      await examApi.publishResults(exam.id);
      toast.success("Results published.");
      await refetchResults();
      onPublished();
      setConfirmOpen(false);
    } catch (err) {
      console.error("Publish failed", err);
      toast.error(
        err instanceof Error && err.message
          ? err.message
          : "Failed to publish results.",
      );
    } finally {
      setPublishing(false);
    }
  };

  // ── Templated report-card print (single + batch) ──────────────────────────
  const activeClass = classSections.find((c) => c.id === activeClassId);
  const activeClassLabel = activeClass
    ? formatClassLabel(activeClass.className, activeClass.sectionName)
    : "";

  const [batchPrintOpen, setBatchPrintOpen] = useState(false);
  const [gradesheetOpen, setGradesheetOpen] = useState(false);
  const [singleRep, setSingleRep] = useState<StudentReport | null>(null);

  const mapperInput = useMemo(
    () => ({
      reports: reports.map((r) => ({
        student: { id: r.student.id, fullname: r.student.fullname, profile: r.student.profile as StudentReport["student"]["profile"] },
        perSubject: r.perSubject,
        totalObtained: r.totalObtained,
        totalFull: r.totalFull,
        gpa: r.gpa,
        overallGrade: r.overallGrade,
        passFail: r.passFail,
        rank: r.rank,
      })),
      subjects: subjectsForActiveClass.map((sid) => {
        const s = subjects.find((sub) => sub.id === sid);
        return { id: sid, name: s?.name || "Subject", code: s?.code || "" };
      }),
      subjectIds: subjectsForActiveClass,
      schoolProfile: schoolProfile as unknown as Parameters<typeof mapPublishReportsToBatchData>[0]["schoolProfile"],
      exam: { title: exam.title, academicYear: exam.academicYear, startDate: exam.startDate, endDate: exam.endDate },
      retake: Boolean(exam.retakeOfId),
      classLabel: activeClassLabel,
    }),
    [reports, subjectsForActiveClass, subjects, schoolProfile, exam.title, exam.academicYear, exam.startDate, exam.endDate, exam.retakeOfId, activeClassLabel],
  );

  const batchData = useMemo(() => mapPublishReportsToBatchData(mapperInput), [mapperInput]);

  const gradesheetData = useMemo(
    () => (gradesheetOpen ? mapPublishReportsToGradesheetData(mapperInput) : null),
    [gradesheetOpen, mapperInput],
  );

  const singleData = useMemo(() => {
    if (!singleRep) return null;
    const card = batchData.cards.find(
      (c) => c.student.fullname === singleRep.student.fullname,
    );
    if (card) return card;
    return mapStudentExamEntryToReportCardData({
      entry: {
        exam: { id: exam.id, title: exam.title, academicYear: exam.academicYear, startDate: exam.startDate, endDate: exam.endDate, resultsPublishedAt: exam.resultsPublishedAt ?? null },
        results: (exam.retakeOfId
          ? subjectsForActiveClass.filter((sid) => singleRep.perSubject[sid]?.result != null)
          : subjectsForActiveClass).map((sid) => {
          const s = findSubject(sid);
          const cell = singleRep.perSubject[sid];
          const r = cell?.result;
          return {
            id: `${singleRep.student.id}-${sid}`,
            subjectId: sid,
            subjectName: s?.name || "Subject",
            subjectCode: s?.code || "",
            marksObtained: r ? ((r.theoryMarks ?? 0) + (r.practicalMarks ?? 0) || r.marksObtained) : null,
            fullMarks: r?.fullMarks ?? null,
            passMarks: r?.passMarks ?? null,
            theoryMarks: r?.theoryMarks ?? null,
            practicalMarks: r?.practicalMarks ?? null,
            grade: cell?.grade ?? null,
            gradePoint: null,
            passStatus: r?.passStatus ?? null,
            isAbsent: r?.isAbsent ?? false,
            remarks: null,
            attendanceStatus: null,
          };
        }),
        summary: { totalMarksObtained: singleRep.totalObtained, totalFullMarks: singleRep.totalFull, percentage: singleRep.totalFull > 0 ? Math.round((singleRep.totalObtained / singleRep.totalFull) * 100 * 10) / 10 : null, passStatus: singleRep.passFail },
      },
      studentName: singleRep.student.fullname,
      studentProfile: { admissionNumber: singleRep.student.profile?.admissionNumber, rollNumber: singleRep.student.profile?.rollNumber },
      schoolProfile: schoolProfile as unknown as Parameters<typeof mapStudentExamEntryToReportCardData>[0]["schoolProfile"],
    });
  }, [singleRep, batchData, exam, subjectsForActiveClass, subjects, schoolProfile]);

  const downloadOne = (rep: StudentReport) => {
    if (!schoolProfile) {
      toast.error("School profile not loaded yet.");
      return;
    }
    setSingleRep(rep);
  };

  const printAll = () => {
    if (reports.length === 0) {
      toast.error("No students to print.");
      return;
    }
    setBatchPrintOpen(true);
  };

  const openGradesheet = () => setGradesheetOpen(true);

  // ── Render ────────────────────────────────────────────────────────────────
  if (recheckOpen) {
    return <RecheckMarksPanel key={exam.id} exam={exam} classSections={classSections} subjects={subjects} onClose={() => setRecheckOpen(false)} />;
  }

  return (
    <Card className="space-y-5 p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
          <Trophy className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Publish &amp; Report Cards
          </h3>
          <p className="text-sm text-gray-500">
            Publish locks every entered subject and stamps the exam as
            released. Use the roster below to download or print report cards.
          </p>
        </div>
        {alreadyPublished ? (
          <Badge variant="default" className="gap-1">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Published {formatLongDate(exam.resultsPublishedAt!)}
          </Badge>
        ) : (
          <Badge variant={allPairsEntered ? "default" : "secondary"}>
            {enteredPairs}/{requiredPairs} subjects entered
          </Badge>
        )}
      </div>

      {!alreadyPublished && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-700 dark:bg-gray-900/40">
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
            <Lock className="h-4 w-4" />
            {allPairsEntered
              ? "All scheduled subjects have entries. You can publish now."
              : `Waiting on ${requiredPairs - enteredPairs} subject${requiredPairs - enteredPairs === 1 ? "" : "s"} before publish is enabled.`}
          </div>
          <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setRecheckOpen(true)}>Recheck Marks</Button>
          <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
            <AlertDialogTrigger asChild>
              <Button
                disabled={!canPublish || !allPairsEntered || !exam.isCompleted}
                title={
                  !canPublish
                    ? "Needs results:manage or results:publish"
                    : !exam.isCompleted
                      ? "Mark the exam completed first"
                      : !allPairsEntered
                        ? "Enter every scheduled subject first"
                        : ""
                }
              >
                {publishing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trophy className="h-4 w-4" />
                )}
                Publish Results
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Publish results for this exam?</AlertDialogTitle>
                <AlertDialogDescription>
                  Every entered row will be stamped published and the exam will
                  be marked as released. Report cards become downloadable. The
                  action is audit-logged.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handlePublish}>
                  Confirm Publish
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          </div>
        </div>
      )}

      {alreadyPublished && (
        <RetakePanel examId={exam.id} examTitle={exam.title} classSections={classSections} subjects={subjects} />
      )}

      {alreadyPublished && <div className="space-y-3 rounded-md border p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><div><h4 className="font-semibold">Best score marksheet</h4><p className="text-sm text-muted-foreground">Highest published mark per student and subject across this exam and all its retake rounds.</p></div><div className="flex flex-wrap gap-2">{exam.retakeOfId && <Button variant="outline" disabled={bestScoresQuery.isLoading || bestScoreStudentsQuery.isLoading || !finalBestMarksheet?.cards.length} onClick={() => setBestPrintOpen(true)}><Printer className="mr-2 h-4 w-4" />Print final marksheets</Button>}<Button variant="outline" onClick={() => setBestScoresOpen((open) => !open)}>{bestScoresOpen ? "Hide best scores" : "View best scores"}</Button></div></div>
        {bestScoresOpen && <div className="space-y-2"><div className="flex flex-wrap gap-2"><Input className="max-w-sm" placeholder="Search by student name or ID" value={bestScoreSearch} onChange={(e) => setBestScoreSearch(e.target.value)} /></div><div className="max-h-72 overflow-auto rounded border"><table className="w-full text-sm"><thead><tr className="bg-muted text-left"><th className="p-2">Student ID</th><th className="p-2">Student name</th><th className="p-2">Subject</th><th className="p-2">Best marks</th><th className="p-2">Attempt</th></tr></thead><tbody>{filteredBestScores.map((row) => <tr key={`${row.studentId}-${row.subjectId}`} className="border-t"><td className="p-2">{row.studentId}</td><td className="p-2">{bestScoreStudentNames.get(row.studentId) ?? (bestScoreStudentsQuery.isLoading ? "Loading…" : "Name unavailable")}</td><td className="p-2">{findSubject(row.subjectId)?.name ?? row.subjectId}</td><td className="p-2">{row.marksObtained ?? "—"}/{row.fullMarks ?? "—"}</td><td className="p-2">{(row as typeof row & { attempt?: { title: string; round: number } }).attempt?.title ?? exam.title}</td></tr>)}</tbody></table>{bestScoresQuery.isLoading && <p className="p-3 text-sm">Loading best scores…</p>}{bestScoresQuery.isError && <p className="p-3 text-sm text-destructive">Could not load best scores.</p>}{!bestScoresQuery.isLoading && !filteredBestScores.length && <p className="p-3 text-sm text-muted-foreground">No students match this search.</p>}</div></div>}
      </div>}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium text-gray-500">Class roster</p>
          <Select value={activeClassId} onValueChange={setActiveClassId}>
            <SelectTrigger className="w-64">
              <SelectValue placeholder="Pick a class" />
            </SelectTrigger>
            <SelectContent>
              {allClassIds.map((id) => {
                const cs = classSections.find((c) => c.id === id);
                return (
                  <SelectItem key={id} value={id}>
                    {cs ? formatClassLabel(cs.className, cs.sectionName) : id}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={openGradesheet}
            disabled={reports.length === 0 || !schoolProfile}
            title="Export or print this class's marks table (Excel, PDF, Print)"
          >
            <Table2 className="h-4 w-4" />
            Export Gradesheet
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={printAll}
            disabled={reports.length === 0 || !schoolProfile}
            title="Print one report card per student"
          >
            <Printer className="h-4 w-4" />
            Print Report Cards
          </Button>
        </div>
      </div>

      {resultsLoading || rosterLoading ? (
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading roster…
        </div>
      ) : reports.length === 0 ? (
        <p className="text-xs text-gray-500">
          No students in this class roster.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse text-sm">
            <thead>
              <tr className="bg-gray-50 text-left dark:bg-gray-900">
                <th className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                  Rank
                </th>
                <th className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                  Roll
                </th>
                <th className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                  Name
                </th>
                {subjectsForActiveClass.map((sid) => {
                  const subject = findSubject(sid);
                  const name = subject?.name?.trim();
                  const code = subject?.code?.trim();
                  return (
                    <th
                      key={sid}
                      scope="col"
                      className="border border-gray-200 px-3 py-2 dark:border-gray-700"
                    >
                      <div className="min-w-28 max-w-44 whitespace-normal break-words">
                        <span className="block">{name || code || "Unknown subject"}</span>
                        {name && code && (
                          <span className="mt-1 block text-xs font-normal text-gray-500 dark:text-gray-400">
                            {code}
                          </span>
                        )}
                      </div>
                    </th>
                  );
                })}
                <th className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                  Total
                </th>
                <th className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                  GPA
                </th>
                <th className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                  Grade
                </th>
                <th className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                  Result
                </th>
                <th className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                  Report
                </th>
              </tr>
            </thead>
            <tbody>
              {reports.map((rep) => (
                <tr key={rep.student.id}>
                  <td className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                    {rep.rank > 0 ? rep.rank : "—"}
                  </td>
                  <td className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                    {rep.student.profile?.rollNumber || "—"}
                  </td>
                  <td className="border border-gray-200 px-3 py-2 font-medium dark:border-gray-700">
                    {rep.student.fullname}
                  </td>
                  {subjectsForActiveClass.map((sid) => {
                    const cell = rep.perSubject[sid];
                    const r = cell?.result;
                    const obtained = r
                      ? r.isAbsent
                        ? "ABS"
                        : String(
                            (r.theoryMarks ?? 0) + (r.practicalMarks ?? 0) ||
                              r.marksObtained ||
                              0,
                          )
                      : "—";
                    return (
                      <td
                        key={sid}
                        className="border border-gray-200 px-3 py-2 text-center dark:border-gray-700"
                      >
                        {obtained}
                      </td>
                    );
                  })}
                  <td className="border border-gray-200 px-3 py-2 font-medium dark:border-gray-700">
                    {rep.totalObtained}/{rep.totalFull}
                  </td>
                  <td className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                    {rep.gpa.toFixed(2)}
                  </td>
                  <td className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                    {rep.overallGrade || "—"}
                  </td>
                  <td className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                    <Badge
                      variant={
                        rep.passFail === "Pass"
                          ? "default"
                          : rep.passFail === "Fail"
                            ? "destructive"
                            : "secondary"
                      }
                    >
                      {rep.passFail}
                    </Badge>
                  </td>
                  <td className="border border-gray-200 px-3 py-2 dark:border-gray-700">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => downloadOne(rep)}
                      disabled={!schoolProfile}
                      title="Print this student's report card"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Report Card
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {singleData && (
        <PrintPreviewDialog
          open={Boolean(singleRep)}
          onOpenChange={(o) => { if (!o) setSingleRep(null); }}
          kind="reportCard"
          data={singleData}
        />
      )}
      {gradesheetData && (
        <GradesheetExportDialog
          open={gradesheetOpen}
          onOpenChange={setGradesheetOpen}
          data={gradesheetData}
        />
      )}
      {batchData.cards.length > 0 && (
        <PrintPreviewDialog
          open={batchPrintOpen}
          onOpenChange={setBatchPrintOpen}
          kind="reportCardBatch"
          data={batchData}
        />
      )}
      {finalBestMarksheet && <PrintPreviewDialog open={bestPrintOpen} onOpenChange={setBestPrintOpen} kind="reportCardBatch" data={finalBestMarksheet} />}
    </Card>
  );
}
