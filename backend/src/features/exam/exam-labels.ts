import { examPrisma } from "./exam.repo";

export type ClassLabel = {
  id: string;
  name: string;
  grade: string;
  parentClassId: string | null;
  parentName: string | null;
};

export type SubjectLabel = { id: string; name: string; code: string };

// Section rows carry a parentClass *id*; resolve those to names so callers can
// show "Class - Section" without another round-trip.
export const loadClassLabels = async (classIds: string[]): Promise<Map<string, ClassLabel>> => {
  if (classIds.length === 0) return new Map();
  const classes: { id: string; name: string; grade: string; parentClass: string | null }[] =
    await examPrisma.class.findMany({
      where: { id: { in: classIds } },
      select: { id: true, name: true, grade: true, parentClass: true },
    });

  const parentIds = [
    ...new Set(classes.map((c) => c.parentClass).filter((id): id is string => !!id)),
  ];
  const parents: { id: string; name: string }[] = parentIds.length
    ? await examPrisma.class.findMany({
        where: { id: { in: parentIds } },
        select: { id: true, name: true },
      })
    : [];
  const parentMap = new Map(parents.map((p) => [p.id, p.name]));

  return new Map(
    classes.map((c) => [
      c.id,
      {
        id: c.id,
        name: c.name,
        grade: c.grade,
        parentClassId: c.parentClass ?? null,
        parentName: c.parentClass ? parentMap.get(c.parentClass) ?? null : null,
      },
    ])
  );
};

export const loadSubjectLabels = async (subjectIds: string[]): Promise<Map<string, SubjectLabel>> => {
  if (subjectIds.length === 0) return new Map();
  const subjects: SubjectLabel[] = await examPrisma.subject.findMany({
    where: { id: { in: subjectIds } },
    select: { id: true, name: true, code: true },
  });
  return new Map(subjects.map((s) => [s.id, s]));
};

export const formatClassLabel = (label: ClassLabel | undefined) => {
  if (!label) return "Class";
  return label.parentName ? `${label.parentName} - ${label.name}` : label.name;
};
