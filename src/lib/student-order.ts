// Keep ordering consistent with backend/src/lib/student-order.ts. Client code
// must not import that file: the backend package is explicitly CommonJS.
const natural = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

export type StudentOrder = {
  id: string;
  name: string;
  roll?: string | null;
  className?: string | null;
  sectionName?: string | null;
  classId?: string | null;
  sectionId?: string | null;
};

function field(a?: string | null, b?: string | null) {
  const x = a?.trim() ?? "", y = b?.trim() ?? "";
  return !x && y ? 1 : x && !y ? -1 : natural.compare(x, y);
}

export function compareStudentOrder(a: StudentOrder, b: StudentOrder) {
  return field(a.className, b.className)
    || field(a.classId, b.classId)
    || field(a.sectionName, b.sectionName)
    || field(a.sectionId, b.sectionId)
    || field(a.roll, b.roll)
    || natural.compare(a.name, b.name)
    || a.id.localeCompare(b.id, "en");
}

export function profileStudentOrder(user: {
  id: string;
  fullname: string;
  studentProfile?: {
    rollNumber?: string | null;
    classId?: string | null;
    sectionId?: string | null;
    class?: { name: string } | null;
    section?: { name: string } | null;
  } | null;
}): StudentOrder {
  const p = user.studentProfile;
  return {
    id: user.id,
    name: user.fullname,
    roll: p?.rollNumber,
    classId: p?.classId,
    sectionId: p?.sectionId,
    className: p?.class?.name,
    sectionName: p?.section?.name,
  };
}
