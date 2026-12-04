"use client";
import { compareStudentOrder } from "@/lib/student-order";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { IdCard, Loader2, Printer, RefreshCcw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { examApi } from "@/service/exam/api";
import { subjectApi } from "@/service/subject/api";
import { studentRecordsApi, type StudentRecordDetail } from "@/service/student-records/api";
import { PrintPreviewDialog } from "@/components/printing/PrintPreviewDialog";
import { buildExamRows, mapSymbolNumberToAdmitCardData } from "@/lib/printing";
import type { ExamScheduleRecord } from "@/lib/printing";
import type { SchoolBrand } from "@/lib/printing/types";
import { formatClassLabel } from "@/lib/class-label";
import type { ClassSection } from "./types";

type Props = {
  examId: string;
  examTitle: string;
  classSections: ClassSection[];
  schoolBrand?: SchoolBrand;
};

export function AdmitCardPanel({ examId, examTitle, classSections, schoolBrand }: Props) {
  const [classSectionId, setClassSectionId] = useState<string>(classSections[0]?.id ?? "");
  const [printStudentId, setPrintStudentId] = useState<string | null>(null);

  const symbolQuery = useQuery({
    queryKey: ["examSymbolNumbers", examId, classSectionId],
    queryFn: () => examApi.listSymbolNumbers(examId, classSectionId),
    enabled: Boolean(examId && classSectionId),
  });

  // Subject list for this exam's schedule — same data the exam routine print
  // already shows, reused here so the admit card lists what the student will
  // actually be examined on.
  const examScheduleQuery = useQuery({
    queryKey: ["examScheduleForAdmitCard", examId],
    queryFn: () => examApi.getById(examId) as Promise<{ schedules?: (ExamScheduleRecord & { classSectionId?: string })[] }>,
    enabled: Boolean(examId),
  });
  const retakeResultsQuery = useQuery({
    queryKey: ["retake-admit-roster", examId, classSectionId],
    queryFn: () => examApi.listResults(examId, { classSectionId }),
    enabled: Boolean(examId && classSectionId),
  });

  const subjectsQuery = useQuery({
    queryKey: ["subjectsForAdmitCard"],
    queryFn: () => subjectApi.getAll({ isActive: true }) as Promise<{ subjects: { id?: string; _id?: string; name: string }[] }>,
  });

  const examRows = useMemo(() => {
    const schedules = ((examScheduleQuery.data?.schedules ?? []) as (ExamScheduleRecord & { classSectionId?: string })[])
      .filter((row) => row.classSectionId === classSectionId);
    const subjectNamesById: Record<string, string> = {};
    (subjectsQuery.data?.subjects ?? []).forEach((s) => {
      const id = s.id ?? s._id;
      if (id) subjectNamesById[id] = s.name;
    });
    return buildExamRows(schedules, subjectNamesById);
  }, [examScheduleQuery.data, subjectsQuery.data, classSectionId]);

  const studentIds = useMemo(
    () => (symbolQuery.data ?? []).map((entry) => entry.studentId),
    [symbolQuery.data]
  );

  const studentsQuery = useQuery({
    queryKey: ["examSymbolStudents", studentIds],
    queryFn: () =>
      Promise.all(studentIds.map((id) => studentRecordsApi.getById(id))),
    enabled: studentIds.length > 0,
  });

  const studentsById = useMemo(() => {
    const map = new Map<string, StudentRecordDetail>();
    (studentsQuery.data ?? []).forEach((record) => map.set(record.student.id, record));
    return map;
  }, [studentsQuery.data]);

  const orderedSymbols = [...(symbolQuery.data ?? [])].sort((a,b) => {
    const key = (id: string) => { const r = studentsById.get(id); return { id, name: r?.student.fullname ?? "", roll: r?.profile?.rollNumber }; };
    return compareStudentOrder(key(a.studentId),key(b.studentId));
  });

  const [generating, setGenerating] = useState(false);
  const handleGenerate = async () => {
    if (!classSectionId) return;
    setGenerating(true);
    try {
      await examApi.generateSymbolNumbers(examId, { classSectionIds: [classSectionId] });
      toast.success("Symbol numbers issued");
      symbolQuery.refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to generate symbol numbers");
    } finally {
      setGenerating(false);
    }
  };

  const printEntry = printStudentId
    ? (symbolQuery.data ?? []).find((e) => e.studentId === printStudentId)
    : null;
  const printStudentRecord = printStudentId ? studentsById.get(printStudentId) : null;
  const printClassSection = classSections.find((c) => c.id === classSectionId);
  const studentExamRows = useMemo(() => {
    const exam = examScheduleQuery.data as { retakeOfId?: string | null; schedules?: (ExamScheduleRecord & { classSectionId?: string })[] } | undefined;
    if (!exam?.retakeOfId || !printStudentRecord) return examRows;
    const studentIds = new Set([printStudentRecord.student.id, printStudentRecord.profile?.id].filter(Boolean));
    const subjectIds = new Set((retakeResultsQuery.data?.items ?? [])
      .filter((row) => studentIds.has(row.studentId))
      .map((row) => row.subjectId));
    const subjectNamesById: Record<string, string> = {};
    (subjectsQuery.data?.subjects ?? []).forEach((s) => { const id = s.id ?? s._id; if (id) subjectNamesById[id] = s.name; });
    const schedules = (exam.schedules ?? []).filter((row) => row.classSectionId === classSectionId && row.subjectId && subjectIds.has(row.subjectId));
    return buildExamRows(schedules, subjectNamesById);
  }, [examScheduleQuery.data, examRows, printStudentRecord, retakeResultsQuery.data, subjectsQuery.data, classSectionId]);

  const admitCardData =
    printEntry && printStudentRecord && schoolBrand
      ? mapSymbolNumberToAdmitCardData({
          school: schoolBrand,
          student: {
            fullname: printStudentRecord.student.fullname,
            admissionNumber: printStudentRecord.profile?.admissionNumber ?? null,
            rollNumber: printStudentRecord.profile?.rollNumber ?? null,
            photoUrl: printStudentRecord.profile?.photoUrl ?? null,
            classLabel: printClassSection?.className ?? "",
            sectionLabel: printClassSection?.sectionName ?? null,
          },
          examTitle,
          symbolNumber: printEntry,
          examRows: studentExamRows,
        })
      : null;

  return (
    <Card className="space-y-4 p-4">
      <div className="flex items-center gap-2">
        <IdCard className="h-4 w-4 text-gray-500" />
        <h4 className="text-sm font-semibold text-gray-900 dark:text-white">Admit Cards</h4>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[220px] space-y-1.5">
          <Select value={classSectionId} onValueChange={setClassSectionId}>
            <SelectTrigger>
              <SelectValue placeholder="Select class / section" />
            </SelectTrigger>
            <SelectContent>
              {classSections.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {formatClassLabel(c.className, c.sectionName)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={handleGenerate}
          disabled={!classSectionId || generating}
        >
          {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCcw className="h-3.5 w-3.5" />}
          Generate symbol numbers
        </Button>
      </div>

      {symbolQuery.isLoading ? (
        <div className="flex items-center justify-center py-6">
          <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
        </div>
      ) : (symbolQuery.data ?? []).length === 0 ? (
        <p className="py-4 text-center text-sm text-gray-500">
          No symbol numbers issued yet for this class/section.
        </p>
      ) : (
        <div className="divide-y rounded-md border">
          {orderedSymbols.map((entry) => {
            const record = studentsById.get(entry.studentId);
            return (
              <div key={entry.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {record?.student.fullname ?? "Loading…"}
                  </p>
                  <p className="text-xs text-gray-500">
                    Symbol No. {entry.symbolNo}
                    {record?.profile?.rollNumber ? ` · Roll ${record.profile.rollNumber}` : ""}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 gap-1.5 text-xs"
                  disabled={!record || !schoolBrand}
                  onClick={() => setPrintStudentId(entry.studentId)}
                >
                  <Printer className="h-3 w-3" /> Print
                </Button>
              </div>
            );
          })}
        </div>
      )}

      {admitCardData && (
        <PrintPreviewDialog
          open={Boolean(printStudentId)}
          onOpenChange={(open) => !open && setPrintStudentId(null)}
          kind="admitCard"
          data={admitCardData}
        />
      )}
    </Card>
  );
}
