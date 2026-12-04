import type { GradesheetData, GradesheetRow, GradesheetSubject } from "../types";
import { mapSchoolProfileToBrand, type PublishPanelReport, type PublishPanelSubject, type SchoolProfileRecord } from "./report-card";

type ResultCell = NonNullable<PublishPanelReport["perSubject"][string]["result"]>;

const obtainedOf = (r: ResultCell) => (r.theoryMarks ?? 0) + (r.practicalMarks ?? 0) || r.marksObtained || 0;
const round1 = (n: number) => Math.round(n * 10) / 10;
const mean = (values: number[]) => (values.length ? round1(values.reduce((a, b) => a + b, 0) / values.length) : null);

/** Bulk roster path: PublishPanel already computed totals/gpa/rank client-side; this only shapes it into a ledger. */
export function mapPublishReportsToGradesheetData(params: {
  reports: PublishPanelReport[];
  subjects: PublishPanelSubject[];
  subjectIds: string[];
  schoolProfile?: SchoolProfileRecord | null;
  exam: { title: string; academicYear: string; startDate: string; endDate: string };
  classLabel: string;
}): GradesheetData {
  const { reports, subjectIds } = params;
  const metaById = new Map(params.subjects.map((s) => [s.id, s]));

  const subjects: GradesheetSubject[] = subjectIds.map((sid) => {
    const meta = metaById.get(sid);
    const fullMarks = reports.find((rep) => rep.perSubject[sid]?.result?.fullMarks != null)?.perSubject[sid].result?.fullMarks ?? null;
    return { id: sid, name: meta?.name || "Subject", code: meta?.code || null, fullMarks };
  });

  const subjectMarks: number[][] = subjectIds.map(() => []);
  const rows: GradesheetRow[] = reports.map((rep) => ({
    id: rep.student.id,
    rank: rep.rank > 0 ? rep.rank : null,
    roll: rep.student.profile?.rollNumber || "—",
    name: rep.student.fullname,
    marks: subjectIds.map((sid, i) => {
      const r = rep.perSubject[sid]?.result;
      if (!r) return null;
      if (r.isAbsent) return "ABS";
      const obtained = obtainedOf(r);
      subjectMarks[i].push(obtained);
      return obtained;
    }),
    totalObtained: rep.totalObtained,
    totalFull: rep.totalFull,
    percentage: rep.totalFull > 0 ? round1((rep.totalObtained / rep.totalFull) * 100) : null,
    gpa: rep.gpa,
    grade: rep.overallGrade,
    result: rep.passFail,
  }));

  const count = (result: string) => rows.filter((r) => r.result === result).length;
  const passed = count("Pass");
  const percentages = rows.flatMap((r) => (r.percentage == null ? [] : [r.percentage]));
  const totals = rows.map((r) => r.totalObtained);

  return {
    school: mapSchoolProfileToBrand(params.schoolProfile),
    examTitle: params.exam.title,
    academicYear: params.exam.academicYear,
    classLabel: params.classLabel,
    examPeriod: `${params.exam.startDate.slice(0, 10)} → ${params.exam.endDate.slice(0, 10)}`,
    generatedOn: new Date().toISOString().slice(0, 10),
    subjects,
    rows,
    summary: {
      students: rows.length,
      passed,
      failed: count("Fail"),
      absent: count("Absent"),
      incomplete: count("Incomplete"),
      passPercentage: rows.length ? round1((passed / rows.length) * 100) : null,
      averagePercentage: mean(percentages),
      highestTotal: totals.length ? Math.max(...totals) : null,
      subjectAverages: subjectMarks.map(mean),
      averageTotal: mean(totals),
    },
  };
}
