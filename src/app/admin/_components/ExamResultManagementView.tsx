"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Check,
  FileText,
  Hash,
  Loader2,
  Plus,
  Printer,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PrintPreviewDialog } from "@/components/printing/PrintPreviewDialog";
import { formatClassLabel } from "@/lib/class-label";
import { buildExamRows, mapSymbolNumbersToAdmitCardBatchData } from "@/lib/printing";
import type { AdmitCardBatchData } from "@/lib/printing/types";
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
import { toast } from "sonner";
import { classApi } from "@/service/class/api";
import { subjectApi } from "@/service/subject/api";
import { studentRecordsApi } from "@/service/student-records/api";
import { academicYearApi } from "@/service/academic-year/api";
import { examApi, type SymbolNumberEntry } from "@/service/exam/api";
import { accountingApi } from "@/service/accounting/api";
import { usePermission } from "@/hooks/usePermission";
import { useRouter } from "next/navigation";
import { CreateExamDialog } from "./exam/CreateExamDialog";
import { formatDate, formatLongDate } from "./exam/utils";
import type { AcademicYearOption } from "./exam/types";

type ClassSection = {
  id: string;
  className: string;
  sectionName: string;
  parentClassId?: string;
};

type Subject = {
  id: string;
  name: string;
  code: string;
  classId: string;
};

type Student = {
  id: string;
  profileId?: string;
  name: string;
  rollNo: string;
  classSectionId: string;
  guardian: string;
  photoUrl?: string;
  symbolNo?: string;
};

type ExamScheduleRow = {
  classSectionId: string;
  examDate: string;
  subjectId: string | null;
  startTime?: string | null;
  endTime?: string | null;
  room?: string | null;
};

type ExamSummary = {
  id: string;
  title: string;
  academicYear: string;
  startDate: string;
  endDate: string;
  classSectionIds: string[];
  dates: string[];
  status: string;
  finalized: boolean;
  allowEditsAfterFinalize: boolean;
  isCompleted?: boolean;
  completedAt?: string | null;
  resultEntryEnabled?: boolean;
  resultEntryEnabledAt?: string | null;
  resultsPublishedAt?: string | null;
  retakeOfId?: string | null;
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
  timestamp: string;
  actor: string;
};

type SchoolProfileLite = {
  schoolName?: string;
  schoolNamePrefix?: string;
  address?: string;
  phone?: string;
  email?: string;
  logoUrl?: string;
  registrationNo?: string;
  receiptFooter?: string;
};

export function ExamResultManagementView() {
  const router = useRouter();
  const [tab, setTab] = useState("exams");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const { hasAny, has } = usePermission();
  const canManageExams = hasAny(["exams:manage", "results:manage"]);
  const canViewExams = hasAny([
    "exams:manage",
    "exams:view",
    "results:manage",
    "results:enter",
    "results:review",
    "results:publish",
  ]);
  const canManageResults = hasAny([
    "results:manage",
    "results:review",
    "results:publish",
  ]);
  const canEnterResults = canManageResults || has("results:enter");

  const [academicYears, setAcademicYears] = useState<AcademicYearOption[]>([]);
  const [classSections, setClassSections] = useState<ClassSection[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [exams, setExams] = useState<ExamSummary[]>([]);
  const [referenceLoading, setReferenceLoading] = useState(true);
  const [schoolProfile, setSchoolProfile] = useState<SchoolProfileLite | null>(
    null,
  );

  const [admitClassFilter, setAdmitClassFilter] = useState<string>("");
  const [admitExamId, setAdmitExamId] = useState<string>("");
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentsTruncated, setStudentsTruncated] = useState(false);
  const [showAdmitPrint, setShowAdmitPrint] = useState(false);
  const [symbolNumbers, setSymbolNumbers] = useState<SymbolNumberEntry[]>([]);
  const [symbolNumbersLoading, setSymbolNumbersLoading] = useState(false);
  const [generatingSymbols, setGeneratingSymbols] = useState(false);
  const [admitExamSchedule, setAdmitExamSchedule] = useState<ExamScheduleRow[]>([]);
  // Null means every student in the class sits the exam; a set restricts it (retakes).
  const [admitRosterIds, setAdmitRosterIds] = useState<Set<string> | null>(null);

  const [historyExamId, setHistoryExamId] = useState<string | null>(null);
  const [historyVersions, setHistoryVersions] = useState<DraftVersion[]>([]);
  const [historyLogs, setHistoryLogs] = useState<AuditLog[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadReference = async () => {
      setReferenceLoading(true);
      try {
        type RawClass = {
          _id?: string;
          id?: string;
          name: string;
          grade?: string;
          parentClass?:
            | string
            | { _id?: string; id?: string; name?: string }
            | null;
        };
        type RawSubject = {
          _id?: string;
          id?: string;
          name: string;
          code: string;
          classId?: string;
        };
        type RawYear = {
          _id?: string;
          id?: string;
          title?: string;
          name?: string;
        };

        const [yearsEnvelope, classRes, subjectRes, examRes, schoolRes] =
          await Promise.all([
            academicYearApi.getAll().catch((error: unknown) => {
              console.error("academicYear fetch failed", error);
              return { data: [] as RawYear[] };
            }),
            classApi.getAll({ isActive: true }).catch((error: unknown) => {
              console.error("class fetch failed", error);
              return { classes: [] as RawClass[] };
            }) as Promise<{ classes: RawClass[] }>,
            subjectApi.getAll({ isActive: true }).catch((error: unknown) => {
              console.error("subject fetch failed", error);
              return { subjects: [] as RawSubject[] };
            }) as Promise<{ subjects: RawSubject[] }>,
            canViewExams || canManageResults
              ? (examApi.list({ limit: 100 }).catch((error: unknown) => {
                  console.error("exam fetch failed", error);
                  return { items: [] as ExamSummary[] };
                }) as Promise<{ items: ExamSummary[] }>)
              : Promise.resolve({ items: [] as ExamSummary[] }),
            accountingApi.getSchoolProfile().catch((error: unknown) => {
              console.error("school profile fetch failed", error);
              return null;
            }),
          ]);
        if (cancelled) return;

        const yearsRaw = (
          yearsEnvelope as { data?: RawYear[] | { items?: RawYear[] } }
        ).data;
        const yearList: RawYear[] = Array.isArray(yearsRaw)
          ? yearsRaw
          : (yearsRaw?.items ?? []);
        const yearOptions: AcademicYearOption[] = yearList
          .map((y) => ({
            id: y.id || y._id || "",
            title: y.title || y.name || "",
          }))
          .filter((option) => option.id && option.title);
        setAcademicYears(yearOptions);

        const classList = classRes?.classes ?? [];
        const classById = new Map<string, RawClass>();
        classList.forEach((row) => {
          const id = row.id ?? row._id ?? "";
          if (id) classById.set(id, row);
        });
        const sectionItems: ClassSection[] = classList.map((row) => {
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
        });
        setClassSections(sectionItems);

        const subjectList = subjectRes?.subjects ?? [];
        setSubjects(
          subjectList.map((row) => ({
            id: row.id ?? row._id ?? "",
            name: row.name,
            code: row.code,
            classId: row.classId ?? "",
          })),
        );

        setExams(examRes?.items ?? []);
        if (schoolRes) setSchoolProfile(schoolRes as SchoolProfileLite);
      } catch (error) {
        console.error("Failed to load exam reference data", error);
      } finally {
        if (!cancelled) setReferenceLoading(false);
      }
    };
    void loadReference();
    return () => {
      cancelled = true;
    };
  }, [canViewExams, canManageResults]);

  // Lazy-fetch students only for the class-section the admin selected in the
  // admit-card tool. Keeps upfront load small and respects the API's 100-row cap.
  useEffect(() => {
    if (!admitClassFilter) {
      setStudents([]);
      setStudentsTruncated(false);
      return;
    }

    let cancelled = false;
    setStudentsLoading(true);
    setStudentsTruncated(false);

    const classSection = classSections.find((cs) => cs.id === admitClassFilter);
    const classIdForStudents = classSection?.parentClassId || admitClassFilter;

    studentRecordsApi
      .getAll({ sortBy: "classRoll", classId: classIdForStudents, limit: 100, status: "active" })
      .then((res) => {
        if (cancelled) return;
        const items = res.items ?? [];
        setStudents(
          items.map((row) => ({
            id: row.id,
            profileId: row.profile?.id,
            name: row.fullname,
            rollNo: row.profile?.rollNumber || "—",
            classSectionId:
              row.profile?.sectionId || row.profile?.classId || "",
            guardian: "",
            photoUrl: row.profile?.photoUrl,
          })),
        );
        const total = res.pagination?.total ?? items.length;
        setStudentsTruncated(total > items.length);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        console.error("student fetch failed", error);
        setStudents([]);
        toast.error("Failed to load students for this class");
      })
      .finally(() => {
        if (!cancelled) setStudentsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [admitClassFilter, classSections]);

  const admitExamIsRetake = useMemo(
    () => Boolean(exams.find((e) => e.id === admitExamId)?.retakeOfId),
    [exams, admitExamId],
  );

  // Symbol numbers + the subject/date/time table for the selected exam —
  // both are per (exam, class-section), fetched together whenever either
  // filter changes.
  useEffect(() => {
    if (!admitExamId || !admitClassFilter) {
      setSymbolNumbers([]);
      setAdmitExamSchedule([]);
      setAdmitRosterIds(null);
      return;
    }

    let cancelled = false;
    setSymbolNumbersLoading(true);

    Promise.all([
      examApi.listSymbolNumbers(admitExamId, admitClassFilter) as Promise<SymbolNumberEntry[]>,
      examApi.getById(admitExamId) as Promise<{ schedules?: ExamScheduleRow[] }>,
      admitExamIsRetake ? examApi.listResults(admitExamId, { classSectionId: admitClassFilter }) : null,
    ])
      .then(([numbers, examDetail, retakeResults]) => {
        if (cancelled) return;
        setSymbolNumbers(numbers ?? []);
        setAdmitRosterIds(
          retakeResults ? new Set(retakeResults.items.map((r) => r.studentId)) : null
        );
        setAdmitExamSchedule(
          (examDetail?.schedules ?? []).filter((s) => s.classSectionId === admitClassFilter)
        );
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        console.error("symbol number / exam schedule fetch failed", error);
        setSymbolNumbers([]);
        setAdmitExamSchedule([]);
        setAdmitRosterIds(null);
      })
      .finally(() => {
        if (!cancelled) setSymbolNumbersLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [admitExamId, admitClassFilter, admitExamIsRetake]);

  const handleGenerateSymbolNumbers = async () => {
    if (!admitExamId || !admitClassFilter) {
      toast.error("Pick an exam and a class/section first.");
      return;
    }
    setGeneratingSymbols(true);
    try {
      const result = await examApi.generateSymbolNumbers(admitExamId, {
        classSectionIds: [admitClassFilter],
      });
      const summary = result.results[0];
      toast.success(
        summary
          ? `${summary.created} symbol number(s) generated, ${summary.skipped} already existed.`
          : "Symbol numbers generated."
      );
      const numbers = await examApi.listSymbolNumbers(admitExamId, admitClassFilter);
      setSymbolNumbers((numbers as SymbolNumberEntry[]) ?? []);
    } catch (error) {
      console.error("Generate symbol numbers failed", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to generate symbol numbers."
      );
    } finally {
      setGeneratingSymbols(false);
    }
  };

  const handleMarkExamCompleted = async (examId: string) => {
    try {
      await examApi.markCompleted(examId);
      setExams((prev) =>
        prev.map((e) =>
          e.id === examId
            ? {
                ...e,
                isCompleted: true,
                completedAt: new Date().toISOString(),
              }
            : e,
        ),
      );
      toast.success("Exam marked as completed.");
    } catch (error) {
      console.error("Mark completed failed", error);
      toast.error("Failed to mark exam completed.");
    }
  };

  const handleDeleteExam = async (examId: string) => {
    try {
      await examApi.delete(examId);
      setExams((prev) => prev.filter((exam) => exam.id !== examId));
      toast.success("Exam deleted.");
    } catch (error) {
      console.error("Delete exam failed", error);
      toast.error("Failed to delete exam.");
    }
  };

  const openHistory = async (examId: string) => {
    setHistoryExamId(examId);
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
          timestamp: log.createdAt,
          actor: log.actor,
        })),
      );
    } catch (error) {
      console.error("Load history failed", error);
      toast.error("Failed to load history.");
    } finally {
      setHistoryLoading(false);
    }
  };

  const admitStudents = useMemo(() => {
    const roster = admitRosterIds
      ? students.filter(
          (s) => admitRosterIds.has(s.id) || (s.profileId && admitRosterIds.has(s.profileId))
        )
      : students;
    if (symbolNumbers.length === 0) return roster;
    const symbolByStudentId = new Map(symbolNumbers.map((s) => [s.studentId, s.symbolNo]));
    return roster.map((student) => ({
      ...student,
      symbolNo:
        symbolByStudentId.get(student.id) ??
        (student.profileId ? symbolByStudentId.get(student.profileId) : undefined),
    }));
  }, [students, symbolNumbers, admitRosterIds]);

  const admitCardBatchData: AdmitCardBatchData | null = useMemo(() => {
    if (!admitClassFilter || !admitExamId) return null;
    const readyStudents = admitStudents.filter((s) => s.symbolNo);
    if (readyStudents.length === 0) return null;

    const selectedExam = exams.find((e) => e.id === admitExamId);
    const classInfo = classSections.find((item) => item.id === admitClassFilter);
    const subjectNamesById: Record<string, string> = {};
    subjects.forEach((s) => { subjectNamesById[s.id] = s.name; });
    const schedules = admitExamSchedule.map((row, index) => ({
      id: `${admitClassFilter}-${index}`,
      examDate: row.examDate,
      subjectId: row.subjectId,
      startTime: row.startTime ?? null,
      endTime: row.endTime ?? null,
      room: row.room ?? null,
    }));

    return mapSymbolNumbersToAdmitCardBatchData({
      school: {
        schoolName: schoolProfile?.schoolName || "School Name",
        schoolNamePrefix: schoolProfile?.schoolNamePrefix,
        address: schoolProfile?.address,
        phone: schoolProfile?.phone,
        email: schoolProfile?.email,
        logoUrl: schoolProfile?.logoUrl,
        registrationNo: schoolProfile?.registrationNo,
        receiptFooter: schoolProfile?.receiptFooter,
      },
      examTitle: selectedExam?.title || "Exam",
      schedules,
      subjectNamesById,
      cards: readyStudents.map((student) => ({
        student: {
          fullname: student.name,
          rollNumber: student.rollNo,
          photoUrl: student.photoUrl ?? null,
          classLabel: classInfo?.className ?? "",
          sectionLabel: classInfo?.sectionName ?? null,
        },
        symbolNo: student.symbolNo ?? null,
      })),
    });
  }, [admitClassFilter, admitExamId, admitStudents, exams, classSections, subjects, admitExamSchedule, schoolProfile]);

  const handleAdmitCardPrint = () => {
    if (!admitClassFilter) {
      toast.error("Pick a class/section first.");
      return;
    }
    if (!admitExamId) {
      toast.error("Pick an exam first.");
      return;
    }
    if (studentsLoading) {
      toast.info("Students are still loading — try again in a moment.");
      return;
    }
    if (admitStudents.length === 0) {
      toast.error("No students found for the selected class/section.");
      return;
    }
    const missingSymbols = admitStudents.filter((s) => !s.symbolNo).length;
    if (missingSymbols > 0) {
      toast.error(
        `${missingSymbols} student(s) have no symbol number yet — click "Generate Symbol Numbers" first.`
      );
      return;
    }
    setShowAdmitPrint(true);
  };

  const activeExams = useMemo(
    () => exams.filter((e) => !e.resultsPublishedAt),
    [exams],
  );
  const publishedExams = useMemo(
    () => exams.filter((e) => !!e.resultsPublishedAt),
    [exams],
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Exam & Result Management
        </h2>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          Manage exams, schedules, admit cards, and publications with a
          spreadsheet-like workflow.
        </p>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <TabsList>
          {canViewExams && <TabsTrigger value="exams">Exams</TabsTrigger>}
          {canManageExams && (
            <TabsTrigger value="admit-cards">Admit Cards</TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="exams" className="space-y-6">
          {/* ── Active exams ─────────────────────────────────────────────── */}
          <Card className="space-y-4 p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Exam Schedules
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Drafts, finalized routines, export and print-ready workflows.
                </p>
              </div>
              {canManageExams && (
                <Button onClick={() => setCreateDialogOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Create Exam
                </Button>
              )}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {referenceLoading && (
                <p className="text-xs text-gray-500">Loading exams...</p>
              )}
              {!referenceLoading && activeExams.length === 0 && (
                <p className="text-xs text-gray-500">
                  No active exams. Click Create Exam to begin.
                </p>
              )}
              {activeExams.map((exam) => (
                <Card key={exam.id} className="space-y-2 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        {exam.title}
                      </p>
                      <p className="text-xs text-gray-500">
                        {exam.academicYear} • {exam.dates.length} exam days
                      </p>
                    </div>
                    <Badge variant={exam.finalized ? "default" : "secondary"}>
                      {exam.finalized ? "Finalized" : "Draft"}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline">
                      <Calendar className="h-3 w-3" />
                      {formatDate(exam.startDate)} - {formatDate(exam.endDate)}
                    </Badge>
                    <Badge variant="outline">
                      {exam.classSectionIds.length} classes
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {canManageExams && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          router.push(`/admin/exams/${exam.id}?step=schedule`)
                        }
                      >
                        Manage
                      </Button>
                    )}
                    {canManageResults &&
                      exam.finalized &&
                      !exam.isCompleted && (
                        <Button
                          size="sm"
                          variant="default"
                          onClick={() => handleMarkExamCompleted(exam.id)}
                        >
                          <Check className="h-4 w-4" />
                          Mark Completed
                        </Button>
                      )}
                    {exam.isCompleted && (
                      <Badge
                        variant="default"
                        className="h-8 flex items-center"
                      >
                        <Check className="h-3 w-3 mr-1" />
                        Completed
                      </Badge>
                    )}
                    {canEnterResults && exam.isCompleted && (
                      <Button
                        size="sm"
                        variant="default"
                        onClick={() =>
                          router.push(`/admin/exams/${exam.id}?step=marks`)
                        }
                      >
                        <FileText className="h-4 w-4" />
                        Enter Marks
                      </Button>
                    )}
                    {exam.finalized && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openHistory(exam.id)}
                      >
                        <ShieldCheck className="h-4 w-4" />
                        Audit & Versions
                      </Button>
                    )}
                    {canManageExams && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30"
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete exam?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This permanently removes &quot;{exam.title}&quot;,
                              its schedules, versions, audit logs, and results.
                              This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDeleteExam(exam.id)}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              Confirm delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </Card>

          {/* ── Published exams ──────────────────────────────────────────── */}
          {(publishedExams.length > 0 || referenceLoading) && (
            <Card className="space-y-4 p-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Results Published
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Completed exams whose results have been released.
                </p>
              </div>

              {referenceLoading ? (
                <p className="text-xs text-gray-500">Loading...</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full border-collapse text-sm">
                    <thead>
                      <tr className="bg-gray-50 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 dark:bg-gray-900 dark:text-gray-400">
                        <th className="border border-gray-200 px-4 py-2 dark:border-gray-700">
                          Exam
                        </th>
                        <th className="border border-gray-200 px-4 py-2 dark:border-gray-700">
                          Academic Year
                        </th>
                        <th className="border border-gray-200 px-4 py-2 dark:border-gray-700">
                          Period
                        </th>
                        <th className="border border-gray-200 px-4 py-2 dark:border-gray-700">
                          Classes
                        </th>
                        <th className="border border-gray-200 px-4 py-2 dark:border-gray-700">
                          Published On
                        </th>
                        <th className="border border-gray-200 px-4 py-2 dark:border-gray-700">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {publishedExams.map((exam) => (
                        <tr
                          key={exam.id}
                          className="hover:bg-gray-50 dark:hover:bg-gray-900/40"
                        >
                          <td className="border border-gray-200 px-4 py-2 font-medium text-gray-900 dark:border-gray-700 dark:text-white">
                            <div className="flex items-center gap-2">
                              {exam.title}
                              <Badge
                                variant="default"
                                className="gap-1 text-xs"
                              >
                                <Check className="h-3 w-3" />
                                Published
                              </Badge>
                            </div>
                          </td>
                          <td className="border border-gray-200 px-4 py-2 text-gray-600 dark:border-gray-700 dark:text-gray-400">
                            {exam.academicYear}
                          </td>
                          <td className="border border-gray-200 px-4 py-2 text-gray-600 dark:border-gray-700 dark:text-gray-400">
                            {formatDate(exam.startDate)} –{" "}
                            {formatDate(exam.endDate)}
                          </td>
                          <td className="border border-gray-200 px-4 py-2 text-gray-600 dark:border-gray-700 dark:text-gray-400">
                            {exam.classSectionIds.length}
                          </td>
                          <td className="border border-gray-200 px-4 py-2 text-gray-600 dark:border-gray-700 dark:text-gray-400">
                            {formatLongDate(exam.resultsPublishedAt!)}
                          </td>
                          <td className="border border-gray-200 px-4 py-2 dark:border-gray-700">
                            <div className="flex flex-wrap gap-1">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  router.push(
                                    `/admin/exams/${exam.id}?step=publish`,
                                  )
                                }
                              >
                                <FileText className="h-3.5 w-3.5" />
                                View
                              </Button>
                              {canManageExams && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    router.push(
                                      `/admin/exams/${exam.id}?step=schedule`,
                                    )
                                  }
                                >
                                  Edit
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => openHistory(exam.id)}
                              >
                                <ShieldCheck className="h-3.5 w-3.5" />
                                Audit
                              </Button>
                              {canManageExams && (
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>
                                        Delete exam?
                                      </AlertDialogTitle>
                                      <AlertDialogDescription>
                                        This permanently removes &quot;
                                        {exam.title}&quot;, its schedules,
                                        versions, audit logs, and results. This
                                        action cannot be undone.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>
                                        Cancel
                                      </AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() =>
                                          handleDeleteExam(exam.id)
                                        }
                                        className="bg-red-600 hover:bg-red-700"
                                      >
                                        Confirm delete
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}
        </TabsContent>

        <TabsContent value="admit-cards" className="space-y-4">
          <Card className="space-y-4 p-6">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Admit Cards
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Batch generate and print A5 admit cards (2 per A4 page).
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  onClick={handleGenerateSymbolNumbers}
                  disabled={!admitExamId || !admitClassFilter || generatingSymbols}
                >
                  {generatingSymbols ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Hash className="h-4 w-4" />
                  )}
                  Generate Symbol Numbers
                </Button>
                <Button onClick={handleAdmitCardPrint}>
                  <Printer className="h-4 w-4" />
                  Print
                </Button>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Exam</Label>
                <select
                  value={admitExamId}
                  onChange={(event) => setAdmitExamId(event.target.value)}
                  className="h-10 w-full rounded-md border border-gray-200 bg-white px-3 text-sm text-gray-900 shadow-xs outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                >
                  <option value="">Pick an exam</option>
                  {exams.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title} ({item.academicYear})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label>Class & Section</Label>
                <select
                  value={admitClassFilter}
                  onChange={(event) => setAdmitClassFilter(event.target.value)}
                  className="h-10 w-full rounded-md border border-gray-200 bg-white px-3 text-sm text-gray-900 shadow-xs outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                >
                  <option value="">Pick a class</option>
                  {classSections.map((item) => (
                    <option key={item.id} value={item.id}>
                      {formatClassLabel(item.className, item.sectionName)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <Card className="space-y-3 border-dashed p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                  Students ({admitStudents.length})
                </p>
                {studentsTruncated && (
                  <span className="text-[11px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                    Showing first 100 — refine the class filter to narrow
                    results.
                  </span>
                )}
              </div>
              {!admitClassFilter ? (
                <p className="text-xs text-gray-500">
                  Pick a class/section above to load its students.
                </p>
              ) : studentsLoading ? (
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Loading students for this class...
                </div>
              ) : admitStudents.length === 0 ? (
                <p className="text-xs text-gray-500">
                  No active students found for this class.
                </p>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {admitStudents.map((student) => {
                    const classInfo = classSections.find(
                      (item) => item.id === student.classSectionId,
                    );
                    return (
                      <div
                        key={student.id}
                        className="flex items-center justify-between rounded-md border border-gray-200 px-3 py-2 text-sm dark:border-gray-700"
                      >
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-white">
                            {student.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            Roll {student.rollNo} • {classInfo?.className}{" "}
                            {classInfo?.sectionName}
                          </p>
                          {student.symbolNo && (
                            <p className="text-xs font-medium text-blue-600">
                              {student.symbolNo}
                            </p>
                          )}
                        </div>
                        {symbolNumbersLoading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-gray-400" />
                        ) : student.symbolNo ? (
                          <Badge variant="outline">Ready</Badge>
                        ) : (
                          <Badge variant="secondary">No symbol</Badge>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </Card>
        </TabsContent>
      </Tabs>

      {admitCardBatchData && (
        <PrintPreviewDialog
          open={showAdmitPrint}
          onOpenChange={setShowAdmitPrint}
          kind="admitCardBatch"
          data={admitCardBatchData}
        />
      )}

      <AlertDialog
        open={!!historyExamId}
        onOpenChange={(open) => {
          if (!open) {
            setHistoryExamId(null);
            setHistoryVersions([]);
            setHistoryLogs([]);
          }
        }}
      >
        <AlertDialogContent className="max-w-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Audit & Versions</AlertDialogTitle>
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

      <CreateExamDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        academicYears={academicYears}
        classSections={classSections}
      />
    </div>
  );
}
