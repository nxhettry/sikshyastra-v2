"use client";

import { useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import { accountingApi } from "@/service/accounting/api";
import { type StudentExamEntry } from "@/service/exam/api";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { bsSuffix } from "@/lib/bs-format";
import { escapeHtml, getFullSchoolName, renderSchoolIdentityHtml } from "@/lib/school-name";
import { PrintPreviewDialog } from "@/components/printing/PrintPreviewDialog";
import { mapStudentExamEntryToReportCardData } from "@/lib/printing/mappers/report-card";

interface StudentProfile {
  admissionNumber?: string;
  rollNumber?: string;
  academicYear?: string;
  class?: { id: string; name: string } | null;
  section?: { id: string; name: string } | null;
}

interface Props {
  open: boolean;
  onClose: () => void;
  entry: StudentExamEntry;
  studentName: string;
  studentProfile: StudentProfile | null;
}

export function ReportCardModal({ open, onClose, entry, studentName, studentProfile }: Props) {
  const printRef = useRef<HTMLDivElement>(null);
  const [printOpen, setPrintOpen] = useState(false);

  const { data: schoolProfile } = useQuery({
    queryKey: ["school-profile"],
    queryFn: () => accountingApi.getSchoolProfile(),
    staleTime: 300_000,
    refetchOnWindowFocus: false,
  });

  const reportCardData = useMemo(
    () =>
      mapStudentExamEntryToReportCardData({
        entry,
        studentName,
        studentProfile,
        schoolProfile: schoolProfile as unknown as Parameters<typeof mapStudentExamEntryToReportCardData>[0]["schoolProfile"],
      }),
    [entry, studentName, studentProfile, schoolProfile],
  );

  const schoolIdentityHtml = useMemo(
    () =>
      renderSchoolIdentityHtml(
        {
          schoolName: schoolProfile?.schoolName ?? "School",
          schoolNamePrefix: schoolProfile?.schoolNamePrefix,
          logoUrl: schoolProfile?.logoUrl,
        },
        escapeHtml,
        { layout: "stacked", logoHeight: "14mm" },
      ),
    [schoolProfile?.schoolName, schoolProfile?.schoolNamePrefix, schoolProfile?.logoUrl],
  );

  const { exam, results, summary } = entry;
  const className = studentProfile?.section?.name ?? studentProfile?.class?.name ?? "—";
  const passClass = summary.passStatus === "Pass" ? "pass" : "fail";

  return (
    <>
    <Sheet open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent side="right" className="w-full sm:max-w-[780px] p-0 flex flex-col">
        <SheetHeader className="flex-row items-center justify-between px-6 pt-5 pb-4 border-b gap-4 shrink-0">
          <SheetTitle className="text-base font-semibold">Report Card</SheetTitle>
          <Button size="sm" onClick={() => setPrintOpen(true)} className="gap-1.5 text-xs">
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF
          </Button>
        </SheetHeader>

        <ScrollArea className="flex-1">
          <div className="p-6">
            <div ref={printRef}>
            {/* School Header */}
            <div className="school-header text-center mb-6 pb-4 border-b-2 border-slate-900">
              <div
                className="[&_h1]:text-xl [&_h1]:font-bold [&_h1]:text-slate-900"
                dangerouslySetInnerHTML={{ __html: schoolIdentityHtml }}
              />
              {schoolProfile?.address && (
                <p className="text-xs text-slate-500 mt-0.5">{schoolProfile.address}</p>
              )}
              <p className="text-sm font-semibold tracking-widest uppercase text-slate-500 mt-2">
                Progress Report Card
              </p>
            </div>

            {/* Student Info */}
            <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 mb-5 p-4 bg-slate-50 rounded-lg border border-slate-200 text-xs">
              <InfoRow label="Student Name" value={studentName} />
              <InfoRow label="Exam" value={exam.title} />
              <InfoRow label="Class / Section" value={className} />
              <InfoRow label="Academic Year" value={exam.academicYear} />
              <InfoRow label="Admission No." value={studentProfile?.admissionNumber ?? "—"} />
              <InfoRow
                label="Exam Period"
                value={`${formatDate(exam.startDate)} – ${formatDate(exam.endDate)}`}
              />
              {studentProfile?.rollNumber && (
                <InfoRow label="Roll No." value={studentProfile.rollNumber} />
              )}
            </div>

            {/* Marks Table */}
            <div className="overflow-x-auto rounded-lg border border-slate-200 mb-5">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    <th className="px-3 py-2.5 text-left font-semibold">Subject</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Full Marks</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Pass Marks</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Theory</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Practical</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Obtained</th>
                    <th className="px-3 py-2.5 text-center font-semibold">Grade</th>
                    <th className="px-3 py-2.5 text-center font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {results.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2 text-slate-700">
                        <span className="font-medium">{r.subjectName}</span>
                        {r.subjectCode && (
                          <span className="ml-1.5 text-slate-400 font-normal">({r.subjectCode})</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right text-slate-500">{r.fullMarks ?? "—"}</td>
                      <td className="px-3 py-2 text-right text-slate-500">{r.passMarks ?? "—"}</td>
                      <td className="px-3 py-2 text-right text-slate-500">{r.theoryMarks ?? "—"}</td>
                      <td className="px-3 py-2 text-right text-slate-500">{r.practicalMarks ?? "—"}</td>
                      <td className="px-3 py-2 text-right font-semibold text-slate-800">
                        {r.isAbsent ? (
                          <span className="text-amber-600 font-medium">Absent</span>
                        ) : (
                          r.marksObtained ?? "—"
                        )}
                      </td>
                      <td className="px-3 py-2 text-center font-bold text-slate-700">
                        {r.grade ?? "—"}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {r.passStatus ? (
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              r.passStatus.toLowerCase() === "pass"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-rose-100 text-rose-700"
                            }`}
                          >
                            {r.passStatus}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-800 text-white font-semibold">
                    <td className="px-3 py-2.5">Total / Result</td>
                    <td className="px-3 py-2.5 text-right">{summary.totalFullMarks}</td>
                    <td className="px-3 py-2.5 text-right">—</td>
                    <td className="px-3 py-2.5 text-right">—</td>
                    <td className="px-3 py-2.5 text-right">—</td>
                    <td className="px-3 py-2.5 text-right">{summary.totalMarksObtained}</td>
                    <td className="px-3 py-2.5 text-center">
                      {summary.percentage != null ? `${summary.percentage}%` : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${passClass === "pass" ? "bg-emerald-200 text-emerald-900" : "bg-rose-200 text-rose-900"}`}
                      >
                        {summary.passStatus}
                      </span>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Signature Area */}
            <div className="flex justify-between items-end mt-10 pt-4">
              <SignatureLine label="Coordinator" />
              <SignatureLine label="Principal" />
              <SignatureLine label="Parent / Guardian" />
            </div>

            <p className="text-center text-[10px] text-slate-400 mt-6">
              Generated on {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}{bsSuffix(new Date())}
              {schoolProfile?.schoolName ? ` · ${getFullSchoolName(schoolProfile)}` : ""}
            </p>
            </div>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
    <PrintPreviewDialog
      open={printOpen}
      onOpenChange={setPrintOpen}
      kind="reportCard"
      data={reportCardData}
    />
    </>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <span className="text-slate-500 min-w-[110px] shrink-0">{label}:</span>
      <span className="text-slate-900 font-semibold">{value}</span>
    </div>
  );
}

function SignatureLine({ label }: { label: string }) {
  return (
    <div className="text-center">
      <div className="border-t border-slate-400 w-40 mb-1" />
      <p className="text-xs text-slate-500">{label}</p>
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
