"use client";

import { useMemo, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PrintPortal, usePrintPortal } from "@/components/printing/PrintPortal";
import { useAuth } from "@/hooks/useAuth";
import { useStudentProfile } from "@/hooks/useStudentProfile";
import { useStudentResults } from "@/hooks/useStudentResults";
import { mapSchoolProfileToBrand } from "@/lib/printing/mappers/report-card";
import { ReportCardTemplate } from "@/lib/printing/templates/report-card/ReportCardTemplate";
import type { ReportCardData } from "@/lib/printing/types";
import type {
  StudentProfileData,
  StudentReportCard,
} from "@/service/student-pwa/api";

const DEFAULT_GRADING_SCALE = [
  { min: 90, grade: "A+", gpa: 4.0 },
  { min: 80, grade: "A", gpa: 3.6 },
  { min: 70, grade: "B+", gpa: 3.2 },
  { min: 60, grade: "B", gpa: 2.8 },
  { min: 50, grade: "C+", gpa: 2.4 },
  { min: 40, grade: "C", gpa: 2.0 },
  { min: 30, grade: "D", gpa: 1.6 },
  { min: 0, grade: "E", gpa: 0.0 },
];

function buildReportCardData(
  report: StudentReportCard,
  profile: StudentProfileData | undefined,
  studentName: string,
): ReportCardData {
  const classLabel = [profile?.className, profile?.sectionName]
    .filter(Boolean)
    .join(" / ") || "—";
  const reportResults = report.results;
  const gradePoints = report.results
    .filter((result) => !result.isAbsent && result.gradePoint != null)
    .map((result) => result.gradePoint as number);
  const gpa = gradePoints.length
    ? gradePoints.reduce((sum, gradePoint) => sum + gradePoint, 0) / gradePoints.length
    : null;
  const configuredScale = profile?.schoolBrand?.gradingScale?.filter(
    (band) => Number.isFinite(band.min) && typeof band.grade === "string",
  );
  const gradingScale = (configuredScale?.length ? configuredScale : DEFAULT_GRADING_SCALE)
    .slice()
    .sort((a, b) => b.min - a.min);
  const overallGrade =
    report.summary.percentage == null
      ? null
      : gradingScale.find((band) => report.summary.percentage! >= band.min)?.grade ??
        gradingScale.at(-1)?.grade ??
        null;

  return {
    school: mapSchoolProfileToBrand(
      profile?.schoolBrand ?? { schoolName: "School" },
    ),
    student: {
      fullname: studentName || profile?.fullname || "Student",
      admissionNumber: profile?.admissionNumber,
      rollNumber: profile?.rollNumber,
      photoUrl: profile?.photoUrl,
      classLabel,
      sectionLabel: profile?.sectionName,
      academicYear: profile?.academicYear ?? report.exam.academicYear,
    },
    examTitle: report.exam.title,
    academicYear: report.exam.academicYear,
    examPeriod: `${report.exam.startDate.slice(0, 10)} – ${report.exam.endDate.slice(0, 10)}`,
    classLabel,
    subjects: reportResults.map((result) => ({
      id: result.id,
      name: result.subjectName,
      code: result.subjectCode,
      fullMarks: result.fullMarks,
      passMarks: result.passMarks,
      theoryMarks: result.theoryMarks,
      practicalMarks: result.practicalMarks,
      obtained: result.isAbsent ? null : result.marksObtained,
      grade: result.grade,
      gradePoint: result.gradePoint,
      passStatus: result.passStatus,
      isAbsent: result.isAbsent,
      remarks: result.remarks,
      attendanceStatus: result.attendanceStatus,
    })),
    totalObtained: report.summary.totalMarksObtained,
    totalFull: report.summary.totalFullMarks,
    percentage: report.summary.percentage,
    gpa,
    overallGrade,
    result: report.summary.passStatus,
    rank: null,
    attendanceSummary:
      reportResults.find((result) => result.attendanceStatus)?.attendanceStatus ?? null,
    generatedOn: new Date().toISOString().slice(0, 10),
  };
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

function displayMark(value: number | null) {
  return value == null ? "—" : String(value);
}

function InfoField({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
        {label}
      </dt>
      <dd className="mt-0.5 break-words text-xs font-semibold text-slate-900">
        {value || "—"}
      </dd>
    </div>
  );
}

function ReportCard({
  data,
  report,
  onDownload,
  isPreparing,
  isBest = false,
}: {
  data: ReportCardData;
  report: StudentReportCard;
  onDownload: () => void;
  isPreparing: boolean;
  isBest?: boolean;
}) {
  const isPassed = report.summary.passStatus.toLowerCase() === "pass";
  const startDate = formatDate(report.exam.startDate);
  const endDate = formatDate(report.exam.endDate);

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {isBest ? "Best marks across exam attempts" : report.exam.retakeRound ? `Retake ${report.exam.retakeRound} report card` : "Published report card"}
          </p>
          <h2 className="mt-1 text-lg font-bold text-slate-900">{report.exam.title}</h2>
        </div>
        <Button onClick={onDownload} disabled={isPreparing} className="gap-2">
          {isPreparing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          Download / print PDF
        </Button>
      </header>

      <div className="space-y-4 p-4 sm:p-6">
        <div className="border-b-2 border-slate-800 pb-4 text-center">
          {data.school.logoUrl && (
            <img
              src={data.school.logoUrl}
              alt={`${data.school.schoolName} logo`}
              className="mx-auto mb-2 h-14 max-w-32 object-contain"
            />
          )}
          {data.school.schoolNamePrefix && (
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              {data.school.schoolNamePrefix}
            </p>
          )}
          <h3 className="text-xl font-bold text-slate-900">{data.school.schoolName}</h3>
          {data.school.motto && (
            <p className="mt-1 text-xs italic text-slate-500">{data.school.motto}</p>
          )}
          {(data.school.address || data.school.city) && (
            <p className="mt-1 text-xs text-slate-500">
              {[data.school.address, data.school.city].filter(Boolean).join(", ")}
            </p>
          )}
          {(data.school.phone || data.school.email) && (
            <p className="mt-0.5 text-xs text-slate-500">
              {[data.school.phone, data.school.email].filter(Boolean).join(" · ")}
            </p>
          )}
          <p className="mt-3 text-sm font-semibold uppercase tracking-widest text-slate-600">
            Progress Report Card
          </p>
        </div>

        <div className="flex flex-col-reverse gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-start">
          <dl className="grid flex-1 grid-cols-2 gap-x-5 gap-y-3 sm:grid-cols-3">
            <InfoField label="Student name" value={data.student.fullname} />
            <InfoField label="Exam" value={data.examTitle} />
            <InfoField label="Class / section" value={data.classLabel} />
            <InfoField label="Academic year" value={data.academicYear} />
            <InfoField label="Admission number" value={data.student.admissionNumber} />
            <InfoField label="Roll number" value={data.student.rollNumber} />
            <InfoField label="Exam period" value={`${startDate} – ${endDate}`} />
            {data.school.registrationNo && (
              <InfoField label="Registration number" value={data.school.registrationNo} />
            )}
          </dl>
          {data.student.photoUrl && (
            <img
              src={data.student.photoUrl}
              alt={`${data.student.fullname} portrait`}
              className="h-24 w-20 self-end rounded-md border border-slate-200 object-cover sm:self-start"
            />
          )}
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[920px] border-collapse text-xs">
            <thead>
              <tr className="bg-slate-800 text-left text-white">
                <th className="px-3 py-3">Subject</th>
                <th className="px-3 py-3">Code</th>
                <th className="px-3 py-3 text-right">Full</th>
                <th className="px-3 py-3 text-right">Pass</th>
                <th className="px-3 py-3 text-right">Theory</th>
                <th className="px-3 py-3 text-right">Practical</th>
                <th className="px-3 py-3 text-right">Obtained</th>
                <th className="px-3 py-3 text-center">Grade</th>
                <th className="px-3 py-3 text-center">Grade point</th>
                <th className="px-3 py-3 text-center">Status</th>
                <th className="px-3 py-3">Attendance</th>
                <th className="px-3 py-3">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.subjects.map((subject) => (
                <tr key={subject.id}>
                  <td className="px-3 py-3 font-semibold text-slate-800">{subject.name}</td>
                  <td className="px-3 py-3 text-slate-500">{subject.code || "—"}</td>
                  <td className="px-3 py-3 text-right">{displayMark(subject.fullMarks)}</td>
                  <td className="px-3 py-3 text-right">{displayMark(subject.passMarks)}</td>
                  <td className="px-3 py-3 text-right">{displayMark(subject.theoryMarks)}</td>
                  <td className="px-3 py-3 text-right">{displayMark(subject.practicalMarks)}</td>
                  <td className="px-3 py-3 text-right font-semibold">
                    {subject.isAbsent ? "Absent" : displayMark(subject.obtained)}
                  </td>
                  <td className="px-3 py-3 text-center">{subject.grade || "—"}</td>
                  <td className="px-3 py-3 text-center">
                    {subject.gradePoint == null ? "—" : subject.gradePoint.toFixed(2)}
                  </td>
                  <td className="px-3 py-3 text-center">
                    {subject.isAbsent ? "Absent" : subject.passStatus || "—"}
                  </td>
                  <td className="px-3 py-3">{subject.attendanceStatus || "—"}</td>
                  <td className="px-3 py-3">{subject.remarks || "—"}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 font-semibold text-slate-900">
                <td className="px-3 py-3" colSpan={2}>Total / result</td>
                <td className="px-3 py-3 text-right">{data.totalFull}</td>
                <td className="px-3 py-3" colSpan={3}>—</td>
                <td className="px-3 py-3 text-right">{data.totalObtained}</td>
                <td className="px-3 py-3 text-center" colSpan={2}>
                  {data.percentage == null ? "—" : `${data.percentage}%`}
                </td>
                <td className="px-3 py-3 text-center">{data.result}</td>
                <td className="px-3 py-3" colSpan={2}>—</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <SummaryValue label="Total obtained" value={`${data.totalObtained} / ${data.totalFull}`} />
          <SummaryValue label="Percentage" value={data.percentage == null ? "—" : `${data.percentage}%`} />
          <SummaryValue label="GPA" value={data.gpa == null ? "—" : data.gpa.toFixed(2)} />
          <SummaryValue label="Overall grade" value={data.overallGrade ?? "—"} />
          <SummaryValue label="Overall result" value={data.result} highlight={isPassed} />
        </div>
      </div>
    </article>
  );
}

function SummaryValue({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-1 text-sm font-bold ${highlight ? "text-emerald-700" : "text-slate-900"}`}>
        {value}
      </p>
    </div>
  );
}

function ResultsSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      {[0, 1].map((item) => (
        <div key={item} className="h-72 rounded-2xl bg-gray-100 dark:bg-gray-900" />
      ))}
    </div>
  );
}

export default function StudentResultsPage() {
  const { user } = useAuth();
  const { data: profile, isLoading: profileLoading } = useStudentProfile();
  const { data, isLoading, isError } = useStudentResults();
  const reports = data?.items ?? [];
  const [printReport, setPrintReport] = useState<StudentReportCard | null>(null);
  const bestReports = useMemo(() => {
    const byId = new Map(reports.map((report) => [report.exam.id, report]));
    const rootFor = (report: StudentReportCard) => {
      let id = report.exam.id;
      const seen = new Set<string>();
      while (byId.get(id)?.exam.retakeOfId && !seen.has(id)) {
        seen.add(id);
        id = byId.get(id)!.exam.retakeOfId!;
      }
      return id;
    };
    const groups = new Map<string, StudentReportCard[]>();
    reports.forEach((report) => {
      const root = rootFor(report);
      groups.set(root, [...(groups.get(root) ?? []), report]);
    });
    return [...groups.values()].map((attempts) => {
      const ordered = [...attempts].sort((a, b) => (a.exam.retakeRound ?? 0) - (b.exam.retakeRound ?? 0));
      const bestBySubject = new Map<string, { result: StudentReportCard["results"][number]; report: StudentReportCard }>();
      const score = (result: StudentReportCard["results"][number]) => result.marksObtained ?? ((result.theoryMarks ?? 0) + (result.practicalMarks ?? 0));
      ordered.forEach((report) => report.results.forEach((result) => {
        const previous = bestBySubject.get(result.subjectId);
        if (!previous || score(result) > score(previous.result)) bestBySubject.set(result.subjectId, { result, report });
      }));
      const results = [...bestBySubject.values()].map(({ result, report }) => ({
        ...result,
        marksObtained: result.isAbsent ? null : score(result),
        remarks: `Best mark from ${report.exam.title}${result.remarks ? ` · ${result.remarks}` : ""}`,
      }));
      const scored = results.filter((result) => !result.isAbsent && result.marksObtained != null && result.fullMarks != null);
      const totalMarksObtained = scored.reduce((sum, result) => sum + (result.marksObtained ?? 0), 0);
      const totalFullMarks = scored.reduce((sum, result) => sum + (result.fullMarks ?? 0), 0);
      const failed = results.some((result) => result.passStatus?.toLowerCase() === "fail");
      const absent = results.some((result) => result.isAbsent);
      const base = ordered[0];
      return {
        exam: { ...base.exam, title: `Final Best Marks - ${base.exam.title}`, retakeRound: undefined },
        results,
        summary: {
          totalMarksObtained,
          totalFullMarks,
          percentage: totalFullMarks ? Math.round((totalMarksObtained / totalFullMarks) * 1000) / 10 : null,
          passStatus: failed ? "Fail" : absent ? "Absent" : "Pass",
        },
      } satisfies StudentReportCard;
    });
  }, [reports]);
  const printData = useMemo(
    () =>
      printReport
        ? buildReportCardData(printReport, profile, user?.fullname ?? "")
        : null,
    [printReport, profile, user?.fullname],
  );
  const { rootRef, requestPrint, isPreparing, active } = usePrintPortal(Boolean(printReport));

  const downloadReport = (report: StudentReportCard) => {
    setPrintReport(report);
    requestPrint();
  };

  return (
    <main className="min-h-screen bg-gray-50/50 px-4 pb-28 pt-8 dark:bg-gray-950">
      <div className="mx-auto max-w-4xl space-y-5">
        <header>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">My Results</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Your published report cards.
          </p>
        </header>

        {isLoading ? <ResultsSkeleton /> : isError ? (
          <p className="rounded-2xl border border-red-200 bg-white p-5 text-sm text-red-700 dark:border-red-900 dark:bg-gray-900 dark:text-red-300">
            Results could not be loaded. Please try again.
          </p>
        ) : reports.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white py-14 text-center dark:border-gray-800 dark:bg-gray-900">
            <p className="font-medium text-gray-600 dark:text-gray-300">No published results yet</p>
            <p className="mt-1 text-xs text-gray-400">Your report cards will appear here when released.</p>
          </div>
        ) : (
          <div className="space-y-5">
            {bestReports.map((report) => (
              <ReportCard
                key={`best-${report.exam.id}`}
                report={report}
                data={buildReportCardData(report, profile, user?.fullname ?? "")}
                onDownload={() => downloadReport(report)}
                isPreparing={isPreparing || profileLoading}
                isBest
              />
            ))}
            {reports.map((report) => (
              <ReportCard
                key={report.exam.id}
                report={report}
                data={buildReportCardData(report, profile, user?.fullname ?? "")}
                onDownload={() => downloadReport(report)}
                isPreparing={isPreparing || profileLoading}
              />
            ))}
          </div>
        )}
      </div>

      {printData && (
        <PrintPortal
          active={active}
          rootRef={rootRef}
          pageRule="size: A4 landscape; margin: 0"
        >
          <ReportCardTemplate
            data={printData}
            variant="modern"
            paperSize="A4"
            orientation="landscape"
            options={{
              signature: false,
              rank: false,
              footer: false,
              ...(printData.gpa == null && printData.overallGrade == null
                ? { gpa: false }
                : {}),
            }}
          />
        </PrintPortal>
      )}
    </main>
  );
}
