import type { ReportCardBatchData, ReportCardData, ReportCardSubject, SchoolBrand, StudentPrint } from "../types";
import type { StudentExamEntry } from "@/service/exam/api";

export type SchoolProfileRecord = {
  schoolName?: string | null;
  schoolNamePrefix?: string | null;
  logoUrl?: string | null;
  address?: string | null;
  city?: string | null;
  phone?: string | null;
  email?: string | null;
  motto?: string | null;
  registrationNo?: string | null;
  receiptFooter?: string | null;
};

export type ReportCardStudentProfile = {
  admissionNumber?: string | null;
  rollNumber?: string | null;
  photoUrl?: string | null;
  className?: string | null;
  sectionName?: string | null;
  academicYear?: string | null;
  symbolNo?: string | null;
};

export function mapSchoolProfileToBrand(sp?: SchoolProfileRecord | null): SchoolBrand {
  return {
    schoolName: sp?.schoolName || "School",
    schoolNamePrefix: sp?.schoolNamePrefix ?? null,
    logoUrl: sp?.logoUrl ?? null,
    address: sp?.address ?? null,
    city: sp?.city ?? null,
    phone: sp?.phone ?? null,
    email: sp?.email ?? null,
    motto: sp?.motto ?? null,
    registrationNo: sp?.registrationNo ?? null,
    receiptFooter: sp?.receiptFooter ?? null,
  };
}

function toStudentPrint(fullname: string, profile?: ReportCardStudentProfile | null, fallbackClass = "—"): StudentPrint {
  return {
    fullname,
    admissionNumber: profile?.admissionNumber ?? null,
    rollNumber: profile?.rollNumber ?? null,
    photoUrl: profile?.photoUrl ?? null,
    classLabel: profile?.className ?? fallbackClass,
    sectionLabel: profile?.sectionName ?? null,
    academicYear: profile?.academicYear ?? null,
  };
}

/** Single-student modal path: StudentExamEntry already carries computed grades/totals. */
export function mapStudentExamEntryToReportCardData(params: {
  entry: StudentExamEntry;
  studentName: string;
  studentProfile?: {
    admissionNumber?: string;
    rollNumber?: string;
    academicYear?: string;
    photoUrl?: string | null;
    class?: { name: string } | null;
    section?: { name: string } | null;
  } | null;
  schoolProfile?: SchoolProfileRecord | null;
  symbolNo?: string | null;
  examPeriod?: string | null;
  remarks?: string | null;
}): ReportCardData {
  const { entry, studentName, studentProfile, schoolProfile } = params;
  const classLabel = studentProfile?.section?.name ?? studentProfile?.class?.name ?? "—";
  const subjects: ReportCardSubject[] = entry.results.map((r) => ({
    id: r.subjectId,
    name: r.subjectName,
    code: r.subjectCode,
    fullMarks: r.fullMarks,
    passMarks: r.passMarks,
    theoryMarks: r.theoryMarks,
    practicalMarks: r.practicalMarks,
    obtained: r.isAbsent ? null : r.marksObtained,
    grade: r.grade,
    gradePoint: r.gradePoint,
    passStatus: r.passStatus,
    isAbsent: r.isAbsent,
    remarks: r.remarks,
    attendanceStatus: r.attendanceStatus,
  }));
  const attendanceHit = entry.results.find((r) => r.attendanceStatus)?.attendanceStatus ?? null;
  return {
    school: mapSchoolProfileToBrand(schoolProfile),
    student: toStudentPrint(
      studentName,
      {
        admissionNumber: studentProfile?.admissionNumber ?? null,
        rollNumber: studentProfile?.rollNumber ?? null,
        photoUrl: studentProfile?.photoUrl ?? null,
        className: classLabel,
        academicYear: studentProfile?.academicYear ?? entry.exam.academicYear,
      },
      classLabel,
    ),
    examTitle: entry.exam.title,
    academicYear: entry.exam.academicYear,
    examPeriod: params.examPeriod ?? `${entry.exam.startDate.slice(0, 10)} → ${entry.exam.endDate.slice(0, 10)}`,
    classLabel,
    symbolNo: params.symbolNo ?? null,
    subjects,
    totalObtained: entry.summary.totalMarksObtained,
    totalFull: entry.summary.totalFullMarks,
    percentage: entry.summary.percentage,
    gpa: null,
    overallGrade: entry.summary.percentage != null ? `${entry.summary.percentage}%` : null,
    result: entry.summary.passStatus,
    rank: null,
    attendanceSummary: attendanceHit,
    remarks: params.remarks ?? null,
    generatedOn: new Date().toISOString().slice(0, 10),
  };
}

export type PublishPanelReport = {
  student: { id: string; fullname: string; profile?: { rollNumber?: string | null; admissionNumber?: string | null; photoUrl?: string | null } | null };
  perSubject: Record<string, {
    result: {
      fullMarks: number | null; passMarks: number | null;
      theoryMarks: number | null; practicalMarks: number | null;
      marksObtained: number | null; isAbsent: boolean; passStatus: string | null;
    } | null;
    grade: string | null;
  }>;
  totalObtained: number; totalFull: number; gpa: number;
  overallGrade: string | null; passFail: string; rank: number;
};

export type PublishPanelSubject = { id: string; name: string; code: string };

/** Bulk roster path: PublishPanel already computed totals/gpa/rank client-side. */
export function mapPublishReportsToBatchData(params: {
  reports: PublishPanelReport[];
  subjects: PublishPanelSubject[];
  subjectIds: string[];
  schoolProfile?: SchoolProfileRecord | null;
  exam: { title: string; academicYear: string; startDate: string; endDate: string };
  retake?: boolean;
  classLabel: string;
  instructions?: string[];
}): ReportCardBatchData {
  const school = mapSchoolProfileToBrand(params.schoolProfile);
  const examPeriod = `${params.exam.startDate.slice(0, 10)} → ${params.exam.endDate.slice(0, 10)}`;
  const byId = new Map(params.subjects.map((s) => [s.id, s]));
  const cards: ReportCardData[] = params.reports.map((rep) => {
    const studentSubjectIds = params.retake
      ? params.subjectIds.filter((sid) => {
          const result = rep.perSubject[sid]?.result;
          return result != null;
        })
      : params.subjectIds;
    const subjects: ReportCardSubject[] = studentSubjectIds.map((sid) => {
      const meta = byId.get(sid);
      const cell = rep.perSubject[sid];
      const r = cell?.result;
      const obtained = !r ? null : r.isAbsent ? null : ((r.theoryMarks ?? 0) + (r.practicalMarks ?? 0) || r.marksObtained);
      return {
        id: sid,
        name: meta?.name || "Subject",
        code: meta?.code || "",
        fullMarks: r?.fullMarks ?? null,
        passMarks: r?.passMarks ?? null,
        theoryMarks: r?.theoryMarks ?? null,
        practicalMarks: r?.practicalMarks ?? null,
        obtained,
        grade: cell?.grade ?? null,
        passStatus: r?.isAbsent ? "ABS" : (r?.passStatus ?? null),
        isAbsent: r?.isAbsent ?? false,
      };
    });
    return {
      school,
      student: toStudentPrint(rep.student.fullname, {
        admissionNumber: rep.student.profile?.admissionNumber ?? null,
        rollNumber: rep.student.profile?.rollNumber ?? null,
        photoUrl: rep.student.profile?.photoUrl ?? null,
        className: params.classLabel,
      }, params.classLabel),
      examTitle: params.exam.title,
      academicYear: params.exam.academicYear,
      examPeriod,
      classLabel: params.classLabel,
      subjects,
      totalObtained: rep.totalObtained,
      totalFull: rep.totalFull,
      percentage: rep.totalFull > 0 ? Math.round((rep.totalObtained / rep.totalFull) * 100 * 10) / 10 : null,
      gpa: rep.gpa,
      overallGrade: rep.overallGrade,
      result: rep.passFail,
      rank: rep.rank > 0 ? rep.rank : null,
      generatedOn: new Date().toISOString().slice(0, 10),
    };
  });
  return {
    school,
    examTitle: params.exam.title,
    academicYear: params.exam.academicYear,
    examPeriod,
    classLabel: params.classLabel,
    instructions: params.instructions,
    generatedOn: new Date().toISOString().slice(0, 10),
    cards,
  };
}
