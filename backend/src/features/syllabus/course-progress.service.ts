import { Prisma } from "@prisma/client";
import prisma from "../../lib/prisma";
import { routineRepository } from "../routine/routine.repo";
import { UnitDto } from "./syllabus.dto";

export type TopicStatus = "PENDING" | "IN_PROGRESS" | "COMPLETE";

export interface CourseProgressTopic {
  subunitLabel?: string;
  id: string;
  label: string;
  status: TopicStatus;
}

export interface CourseProgressUnit {
  section?: "THEORY" | "PRACTICAL";
  id: string;
  label: string;
  total: number;
  completed: number;
  topics: CourseProgressTopic[];
}

export interface CourseProgress {
  key: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  classLabel: string;
  courseTitle: string | null;
  hasSyllabus: boolean;
  total: number;
  completed: number;
  inProgress: number;
  percent: number;
  units: CourseProgressUnit[];
}

export interface CourseProgressResult {
  courses: CourseProgress[];
  overallPercent: number;
}

type ClassRow = { id: string; name: string; grade: string; parentClass: string | null };
type SyllabusRow = {
  subjectId: string;
  classId: string;
  courseTitle: string;
  units: Prisma.JsonValue;
};
type SubjectRow = { id: string; name: string; code: string };

// One (subject, class/section) the viewer cares about. `classCandidates` is
// ordered most-specific first: syllabi are authored against whichever class
// row the admin opened (section or parent), so we fall back outward.
type Target = {
  subjectId: string;
  classCandidates: string[];
  classLabel: string;
};

const classModel = (prisma as unknown as { class: any }).class;
const syllabusModel = (prisma as unknown as { syllabus: any }).syllabus;
const subjectModel = (prisma as unknown as { subject: any }).subject;
const studentProfileModel = (prisma as unknown as { studentProfile: any }).studentProfile;
const optionalSubjectModel = (prisma as unknown as { studentOptionalSubject: any })
  .studentOptionalSubject;

const toStatus = (value: unknown): TopicStatus =>
  value === "COMPLETE" || value === "IN_PROGRESS" ? value : "PENDING";

const percentOf = (done: number, total: number) =>
  total > 0 ? Math.round((done / total) * 100) : 0;

const unique = <T>(values: T[]) => Array.from(new Set(values));

const loadClasses = async (ids: string[]): Promise<Map<string, ClassRow>> => {
  if (ids.length === 0) return new Map();
  const rows: ClassRow[] = await classModel.findMany({
    where: { id: { in: ids } },
    select: { id: true, name: true, grade: true, parentClass: true },
  });
  return new Map(rows.map((row) => [row.id, row]));
};

const classCandidatesFor = (ids: (string | null | undefined)[], classes: Map<string, ClassRow>) => {
  const direct = ids.filter((id): id is string => Boolean(id));
  const parents = direct
    .map((id) => classes.get(id)?.parentClass)
    .filter((id): id is string => Boolean(id));
  return unique([...direct, ...parents]);
};

const classDisplayName = (row?: ClassRow) => row?.name || row?.grade || "";

// Duplicate active rows for the same (subject, class) are merged, matching
// how the admin syllabus list presents them.
const indexSyllabi = (rows: SyllabusRow[]) => {
  const index = new Map<string, { courseTitle: string; units: UnitDto[] }>();
  for (const row of rows) {
    const key = `${row.subjectId}:${row.classId}`;
    const units = Array.isArray(row.units) ? (row.units as unknown as UnitDto[]) : [];
    const existing = index.get(key);
    if (existing) existing.units.push(...units);
    else index.set(key, { courseTitle: row.courseTitle, units: [...units] });
  }
  return index;
};

const buildProgress = (
  target: Target,
  subject: SubjectRow,
  syllabus: { courseTitle: string; units: UnitDto[] } | undefined,
  key: string
): CourseProgress => {
  let total = 0;
  let completed = 0;
  let inProgress = 0;

  const units: CourseProgressUnit[] = (syllabus?.units ?? []).map((unit) => {
    const topics = (unit.topics ?? []).map((topic) => ({
      id: topic.id,
      label: topic.label,
      subunitLabel: unit.subunits?.find(s => s.id === topic.subunitId)?.label,
      status: toStatus(topic.completionStatus),
    }));
    const unitCompleted = topics.filter((t) => t.status === "COMPLETE").length;
    total += topics.length;
    completed += unitCompleted;
    inProgress += topics.filter((t) => t.status === "IN_PROGRESS").length;
    return { section: unit.section || "THEORY", id: unit.id, label: unit.label, total: topics.length, completed: unitCompleted, topics };
  });

  return {
    key,
    subjectId: subject.id,
    subjectName: subject.name,
    subjectCode: subject.code,
    classLabel: target.classLabel,
    courseTitle: syllabus?.courseTitle ?? null,
    hasSyllabus: Boolean(syllabus),
    total,
    completed,
    inProgress,
    percent: percentOf(completed, total),
    units,
  };
};

const resolveTargets = async (targets: Target[]): Promise<CourseProgressResult> => {
  if (targets.length === 0) return { courses: [], overallPercent: 0 };

  const subjectIds = unique(targets.map((t) => t.subjectId));
  const classIds = unique(targets.flatMap((t) => t.classCandidates));

  const [subjects, syllabi]: [SubjectRow[], SyllabusRow[]] = await Promise.all([
    subjectModel.findMany({
      where: { id: { in: subjectIds }, isActive: true },
      select: { id: true, name: true, code: true },
    }),
    syllabusModel.findMany({
      where: { subjectId: { in: subjectIds }, classId: { in: classIds }, isActive: true },
      select: { subjectId: true, classId: true, courseTitle: true, units: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const syllabusIndex = indexSyllabi(syllabi);

  const courses: CourseProgress[] = [];
  const seen = new Set<string>();
  for (const target of targets) {
    const subject = subjectMap.get(target.subjectId);
    const key = `${target.subjectId}:${target.classCandidates[0]}`;
    if (!subject || seen.has(key)) continue;
    seen.add(key);
    const matchedClassId = target.classCandidates.find((id) =>
      syllabusIndex.has(`${target.subjectId}:${id}`)
    );
    const syllabus = matchedClassId
      ? syllabusIndex.get(`${target.subjectId}:${matchedClassId}`)
      : undefined;
    courses.push(buildProgress(target, subject, syllabus, key));
  }

  courses.sort(
    (a, b) => a.classLabel.localeCompare(b.classLabel) || a.subjectName.localeCompare(b.subjectName)
  );

  const totals = courses.reduce(
    (acc, c) => ({ done: acc.done + c.completed, all: acc.all + c.total }),
    { done: 0, all: 0 }
  );

  return { courses, overallPercent: percentOf(totals.done, totals.all) };
};

class CourseProgressService {
  async getStudentCourseProgress(studentUserId: string): Promise<CourseProgressResult> {
    const profile: { id: string; classId: string | null; sectionId: string | null } | null =
      await studentProfileModel.findFirst({
        where: { userId: studentUserId },
        select: { id: true, classId: true, sectionId: true },
      });
    if (!profile?.classId) return { courses: [], overallPercent: 0 };

    const classes = await loadClasses(
      [profile.sectionId, profile.classId].filter((id): id is string => Boolean(id))
    );
    const classCandidates = classCandidatesFor([profile.sectionId, profile.classId], classes);

    const [subjects, optionalEnrollments]: [
      { id: string; isCompulsory: boolean }[],
      { subjectId: string }[],
    ] = await Promise.all([
      subjectModel.findMany({
        where: { classId: { in: classCandidates }, isActive: true },
        select: { id: true, isCompulsory: true },
      }),
      optionalSubjectModel.findMany({
        where: { studentId: profile.id },
        select: { subjectId: true },
      }),
    ]);

    const enrolledOptional = new Set(optionalEnrollments.map((row) => row.subjectId));
    const label = classDisplayName(classes.get(profile.sectionId ?? profile.classId));

    const targets: Target[] = unique(
      subjects.filter((s) => s.isCompulsory || enrolledOptional.has(s.id)).map((s) => s.id)
    ).map((subjectId) => ({ subjectId, classCandidates, classLabel: label }));

    return resolveTargets(targets);
  }

  async getTeacherCourseProgress(teacherUserId: string): Promise<CourseProgressResult> {
    const periods = await routineRepository.findTeacherPeriods(teacherUserId);

    const pairs = new Map<string, { subjectId: string; classId: string; sectionId: string | null }>();
    for (const period of periods) {
      if (!period.subjectId) continue;
      const { classId, sectionId } = period.routine;
      pairs.set(`${period.subjectId}:${classId}:${sectionId ?? ""}`, {
        subjectId: period.subjectId,
        classId,
        sectionId: sectionId ?? null,
      });
    }

    const classes = await loadClasses(
      unique(
        Array.from(pairs.values()).flatMap((p) =>
          [p.classId, p.sectionId].filter((id): id is string => Boolean(id))
        )
      )
    );

    const targets: Target[] = Array.from(pairs.values()).map((pair) => {
      const className = classDisplayName(classes.get(pair.classId));
      const sectionName = pair.sectionId ? classDisplayName(classes.get(pair.sectionId)) : "";
      return {
        subjectId: pair.subjectId,
        classCandidates: classCandidatesFor([pair.sectionId, pair.classId], classes),
        classLabel: sectionName ? `${className} · ${sectionName}` : className,
      };
    });

    return resolveTargets(targets);
  }
}

export const courseProgressService = new CourseProgressService();
