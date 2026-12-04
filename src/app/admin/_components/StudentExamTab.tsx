"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Calendar, ChevronDown, ChevronUp, FileText, Loader2 } from "lucide-react";
import { examApi, type StudentExamEntry } from "@/service/exam/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ReportCardModal } from "./ReportCardModal";
import { bsSuffix } from "@/lib/bs-format";

interface StudentProfile {
  admissionNumber?: string;
  rollNumber?: string;
  academicYear?: string;
  class?: { id: string; name: string } | null;
  section?: { id: string; name: string } | null;
}

interface Props {
  studentId: string;
  studentName: string;
  studentProfile: StudentProfile | null;
}

export function StudentExamTab({ studentId, studentName, studentProfile }: Props) {
  const [expandedExamId, setExpandedExamId] = useState<string | null>(null);
  const [reportCardExam, setReportCardExam] = useState<StudentExamEntry | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["student-exams", studentId],
    queryFn: () => examApi.getStudentExams(studentId),
    enabled: Boolean(studentId),
    staleTime: 120_000,
    refetchOnWindowFocus: false,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
      </div>
    );
  }

  const items = data?.items ?? [];

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
        <BookOpen className="h-10 w-10 text-slate-200" />
        <p className="text-sm font-medium text-slate-500">No published exam results</p>
        <p className="text-xs text-slate-400">Results will appear here once published by the school.</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3">
        {items.map((entry) => (
          <ExamCard
            key={entry.exam.id}
            entry={entry}
            expanded={expandedExamId === entry.exam.id}
            onToggle={() =>
              setExpandedExamId((prev) => (prev === entry.exam.id ? null : entry.exam.id))
            }
            onViewReportCard={() => setReportCardExam(entry)}
          />
        ))}
      </div>

      {reportCardExam && (
        <ReportCardModal
          open={Boolean(reportCardExam)}
          onClose={() => setReportCardExam(null)}
          entry={reportCardExam}
          studentName={studentName}
          studentProfile={studentProfile}
        />
      )}
    </>
  );
}

interface ExamCardProps {
  entry: StudentExamEntry;
  expanded: boolean;
  onToggle: () => void;
  onViewReportCard: () => void;
}

function ExamCard({ entry, expanded, onToggle, onViewReportCard }: ExamCardProps) {
  const { exam, results, summary } = entry;

  const passClass =
    summary.passStatus === "Pass"
      ? "bg-emerald-50 text-emerald-700"
      : "bg-rose-50 text-rose-700";

  const dateRange = `${formatDate(exam.startDate)} – ${formatDate(exam.endDate)}`;

  return (
    <div className="rounded-xl border border-slate-100 bg-white shadow-sm overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full px-4 py-3 flex items-start justify-between gap-3 hover:bg-slate-50 transition-colors text-left"
      >
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-900 truncate">{exam.title}</p>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {dateRange}
            </span>
            <span className="text-xs text-slate-400">{exam.academicYear}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge className={`${passClass} text-[11px] px-2 py-0.5`}>
            {summary.passStatus}
          </Badge>
          {summary.percentage != null && (
            <span className="text-xs font-medium text-slate-600">{summary.percentage}%</span>
          )}
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-slate-100">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-left">
                  <th className="px-4 py-2 font-medium">Subject</th>
                  <th className="px-4 py-2 font-medium text-right">Full</th>
                  <th className="px-4 py-2 font-medium text-right">Obtained</th>
                  <th className="px-4 py-2 font-medium text-center">Grade</th>
                  <th className="px-4 py-2 font-medium text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {results.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-2 text-slate-700">
                      <span className="font-medium">{r.subjectName}</span>
                      {r.subjectCode && (
                        <span className="ml-1.5 text-slate-400">({r.subjectCode})</span>
                      )}
                    </td>
                    <td className="px-4 py-2 text-right text-slate-500">{r.fullMarks ?? "—"}</td>
                    <td className="px-4 py-2 text-right text-slate-800 font-medium">
                      {r.isAbsent ? (
                        <span className="text-amber-600">Absent</span>
                      ) : (
                        r.marksObtained ?? "—"
                      )}
                    </td>
                    <td className="px-4 py-2 text-center">
                      {r.grade ? (
                        <span className="font-semibold text-slate-700">{r.grade}</span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-2 text-center">
                      {r.passStatus ? (
                        <Badge
                          className={`text-[10px] px-1.5 py-0 ${
                            r.passStatus.toLowerCase() === "pass"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {r.passStatus}
                        </Badge>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 font-medium text-slate-700">
                  <td className="px-4 py-2">Total</td>
                  <td className="px-4 py-2 text-right">{summary.totalFullMarks}</td>
                  <td className="px-4 py-2 text-right">{summary.totalMarksObtained}</td>
                  <td className="px-4 py-2 text-center">
                    {summary.percentage != null ? `${summary.percentage}%` : "—"}
                  </td>
                  <td className="px-4 py-2 text-center">
                    <Badge className={`${passClass} text-[10px] px-1.5 py-0`}>
                      {summary.passStatus}
                    </Badge>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="px-4 py-3 flex justify-end border-t border-slate-100">
            <Button
              size="sm"
              variant="outline"
              onClick={onViewReportCard}
              className="text-xs gap-1.5"
            >
              <FileText className="h-3.5 w-3.5" />
              View Report Card
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function formatDate(dateStr: string) {
  try {
    return (
      new Date(dateStr).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      }) + bsSuffix(dateStr)
    );
  } catch {
    return dateStr;
  }
}
