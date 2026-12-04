import { loadSubjectLabels } from "../exam/exam-labels";
import { PerformanceReportQuery } from "./reports.dto";
import { ExamResultRow, reportsRepository } from "./reports.repo";
import { createServiceError, loadClassLabeller, percent, round1 } from "./report-utils";

const TOP_STUDENTS = 10;
const MAX_LIST_ROWS = 300;

const isFailed = (row: ExamResultRow) =>
  row.passStatus?.toLowerCase() === "fail" ||
  (row.marksObtained != null && row.passMarks != null && row.marksObtained < row.passMarks);

/** Marks as a percentage of full marks, or null when the subject was not sat/marked. */
const subjectPct = (row: ExamResultRow) =>
  !row.isAbsent && row.marksObtained != null && row.fullMarks ? (row.marksObtained / row.fullMarks) * 100 : null;

interface StudentAggregate {
  studentId: string;
  classSectionId: string;
  obtained: number;
  full: number;
  failedSubjectIds: string[];
  absentSubjects: number;
  markedSubjects: number;
}

/** A row with neither marks nor a pass/fail verdict is still awaiting marks entry. */
const isUnmarked = (row: ExamResultRow) => !row.isAbsent && row.marksObtained == null && !row.passStatus;

interface StatBucket {
  pcts: number[];
  passed: number;
  sat: number;
}

const bucketStats = (bucket: StatBucket) => ({
  avgPct: bucket.pcts.length ? round1(bucket.pcts.reduce((sum, v) => sum + v, 0) / bucket.pcts.length) : null,
  passRate: percent(bucket.passed, bucket.sat),
  highest: bucket.pcts.length ? round1(Math.max(...bucket.pcts)) : null,
  lowest: bucket.pcts.length ? round1(Math.min(...bucket.pcts)) : null,
});

const emptyBucket = (): StatBucket => ({ pcts: [], passed: 0, sat: 0 });

class PerformanceReportService {
  async listExams() {
    const exams = await reportsRepository.findExamsWithResults();
    return {
      exams: exams.map((exam) => ({
        id: exam.id,
        title: exam.retakeRound > 0 ? `${exam.title} (Retake ${exam.retakeRound})` : exam.title,
        academicYear: exam.academicYear,
        examType: exam.examType,
        startDate: exam.startDate,
        published: !!exam.resultsPublishedAt,
      })),
    };
  }

  async getReport(query: PerformanceReportQuery) {
    const exam = await reportsRepository.findExam(query.examId);
    if (!exam) throw createServiceError("Exam not found", 404);

    const allRows = await reportsRepository.findExamResults(query.examId);
    const classes = await loadClassLabeller(allRows.map((row) => row.classSectionId));
    const rows = query.classId
      ? allRows.filter(
          (row) => row.classSectionId === query.classId || classes.parentOf(row.classSectionId) === query.classId
        )
      : allRows;

    const [subjects, names] = await Promise.all([
      loadSubjectLabels(Array.from(new Set(rows.map((row) => row.subjectId)))),
      reportsRepository.findUserNames(Array.from(new Set(rows.map((row) => row.studentId)))),
    ]);
    const subjectName = (id: string) => subjects.get(id)?.name ?? "Subject";

    const students = new Map<string, StudentAggregate>();
    const bySubject = new Map<string, StatBucket & { classSectionId: string }>();
    const grades = new Map<string, { count: number; pointSum: number; pointCount: number }>();

    for (const row of rows) {
      const student =
        students.get(row.studentId) ??
        ({ studentId: row.studentId, classSectionId: row.classSectionId, obtained: 0, full: 0, failedSubjectIds: [], absentSubjects: 0, markedSubjects: 0 } as StudentAggregate);
      students.set(row.studentId, student);

      const subjectKey = `${row.subjectId}|${row.classSectionId}`;
      const subject = bySubject.get(subjectKey) ?? { ...emptyBucket(), classSectionId: row.classSectionId };
      bySubject.set(subjectKey, subject);

      if (row.isAbsent) {
        student.absentSubjects += 1;
        continue;
      }
      if (isUnmarked(row)) continue;
      student.markedSubjects += 1;
      if (row.marksObtained != null && row.fullMarks) {
        student.obtained += row.marksObtained;
        student.full += row.fullMarks;
      }
      const pct = subjectPct(row);
      if (pct != null) subject.pcts.push(pct);
      subject.sat += 1;
      if (isFailed(row)) student.failedSubjectIds.push(row.subjectId);
      else subject.passed += 1;

      if (row.grade) {
        const grade = grades.get(row.grade) ?? { count: 0, pointSum: 0, pointCount: 0 };
        grade.count += 1;
        if (row.gradePoint != null) {
          grade.pointSum += row.gradePoint;
          grade.pointCount += 1;
        }
        grades.set(row.grade, grade);
      }
    }

    const studentRows = Array.from(students.values()).map((s) => ({
      studentId: s.studentId,
      name: names.get(s.studentId) ?? "Student",
      classSectionId: s.classSectionId,
      classLabel: classes.label(s.classSectionId),
      obtained: round1(s.obtained),
      full: round1(s.full),
      pct: s.full > 0 ? round1((s.obtained / s.full) * 100) : null,
      // null until at least one subject is marked or recorded absent.
      passed:
        s.markedSubjects + s.absentSubjects === 0 ? null : s.failedSubjectIds.length === 0 && s.absentSubjects === 0,
      failedSubjects: s.failedSubjectIds.map(subjectName),
      absentSubjects: s.absentSubjects,
    }));

    const byClass = new Map<string, StatBucket & { students: number; top: (typeof studentRows)[number] | null }>();
    for (const student of studentRows) {
      const bucket = byClass.get(student.classSectionId) ?? { ...emptyBucket(), students: 0, top: null };
      bucket.students += 1;
      if (student.passed != null) bucket.sat += 1;
      if (student.passed) bucket.passed += 1;
      if (student.pct != null) {
        bucket.pcts.push(student.pct);
        if (!bucket.top || (bucket.top.pct ?? 0) < student.pct) bucket.top = student;
      }
      byClass.set(student.classSectionId, bucket);
    }

    const overall = emptyBucket();
    for (const student of studentRows) {
      if (student.passed != null) overall.sat += 1;
      if (student.passed) overall.passed += 1;
      if (student.pct != null) overall.pcts.push(student.pct);
    }
    const overallStats = bucketStats(overall);
    const ranked = studentRows.filter((s) => s.pct != null).sort((a, b) => (b.pct ?? 0) - (a.pct ?? 0));
    const atRisk = studentRows
      .filter((s) => s.passed === false)
      .sort((a, b) => b.failedSubjects.length + b.absentSubjects - (a.failedSubjects.length + a.absentSubjects) || (a.pct ?? 0) - (b.pct ?? 0));

    return {
      exam: {
        id: exam.id,
        title: exam.title,
        academicYear: exam.academicYear,
        examType: exam.examType,
        published: !!exam.resultsPublishedAt,
      },
      summary: {
        students: studentRows.length,
        avgPct: overallStats.avgPct,
        passRate: overallStats.passRate,
        highestPct: overallStats.highest,
        failed: atRisk.length,
        withAbsence: studentRows.filter((s) => s.absentSubjects > 0).length,
        subjects: new Set(rows.map((row) => row.subjectId)).size,
      },
      grades: Array.from(grades, ([grade, g]) => ({
        label: grade,
        count: g.count,
        avgPoint: g.pointCount ? g.pointSum / g.pointCount : null,
      }))
        .sort((a, b) => (b.avgPoint ?? -1) - (a.avgPoint ?? -1) || a.label.localeCompare(b.label))
        .map(({ label, count }) => ({ label, count })),
      classes: Array.from(byClass, ([classSectionId, bucket]) => ({
        classSectionId,
        classLabel: classes.label(classSectionId),
        students: bucket.students,
        ...bucketStats(bucket),
        topStudent: bucket.top ? { name: bucket.top.name, pct: bucket.top.pct } : null,
      })).sort((a, b) => a.classLabel.localeCompare(b.classLabel)),
      subjects: Array.from(bySubject, ([key, bucket]) => ({
        subjectId: key.split("|")[0],
        subjectName: subjectName(key.split("|")[0]),
        classLabel: classes.label(bucket.classSectionId),
        students: bucket.sat,
        ...bucketStats(bucket),
      })).sort((a, b) => (a.avgPct ?? 101) - (b.avgPct ?? 101)),
      toppers: ranked.slice(0, TOP_STUDENTS).map((s, index) => ({ rank: index + 1, ...s })),
      atRisk: atRisk.slice(0, MAX_LIST_ROWS),
      atRiskTotal: atRisk.length,
    };
  }
}

export const performanceReportService = new PerformanceReportService();
