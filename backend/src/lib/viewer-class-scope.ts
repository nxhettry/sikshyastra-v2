import prisma from "./prisma";

export type ViewerClassScope = { all: true } | { all: false; classIds: Set<string> };

type Viewer = {
  userId: string;
  role: string;
  permissions?: string[];
};

const GUARDIAN_ROLES = new Set(["parent", "guardian"]);

// A section row's timetable/exam may be keyed on the parent class, so a
// viewer who belongs to a section can also see its parent's entries.
const withParentClasses = async (ids: string[]): Promise<Set<string>> => {
  const scope = new Set(ids);
  if (ids.length === 0) return scope;
  const rows = await prisma.class.findMany({
    where: { id: { in: ids } },
    select: { parentClass: true },
  });
  rows.forEach((row) => {
    if (row.parentClass) scope.add(row.parentClass);
  });
  return scope;
};

const studentClassIds = async (studentUserIds: string[]) => {
  if (studentUserIds.length === 0) return [];
  const profiles = await prisma.studentProfile.findMany({
    where: { userId: { in: studentUserIds } },
    select: { classId: true, sectionId: true },
  });
  return profiles.flatMap((p) => [p.classId, p.sectionId]).filter((id): id is string => !!id);
};

const guardianChildUserIds = async (guardianUserId: string) => {
  const links = await prisma.studentGuardianLink.findMany({
    where: { guardian: { linkedUserId: guardianUserId } },
    select: { student: { select: { userId: true } } },
  });
  return links.map((link) => link.student.userId);
};

/**
 * Which classes a viewer may read routines/exam schedules for. Holders of any
 * `allPermissions` see every class; students see their own class; parents see
 * their linked children's classes; everyone else sees nothing.
 */
export const resolveViewerClassScope = async (
  viewer: Viewer,
  allPermissions: string[]
): Promise<ViewerClassScope> => {
  const granted = new Set(viewer.permissions ?? []);
  if (allPermissions.some((permission) => granted.has(permission))) {
    return { all: true };
  }

  const role = viewer.role.toLowerCase();
  let ids: string[] = [];
  if (role === "student") {
    ids = await studentClassIds([viewer.userId]);
  } else if (GUARDIAN_ROLES.has(role)) {
    ids = await studentClassIds(await guardianChildUserIds(viewer.userId));
  }

  return { all: false, classIds: await withParentClasses(ids) };
};

export const scopeAllowsClass = (scope: ViewerClassScope, classId: string) =>
  scope.all || scope.classIds.has(classId);
