import { studentRecordsApi, type StudentRecordListItem } from "./api";
import { compareStudentOrder } from "@/lib/student-order";
function compareStudents(a: StudentRecordListItem, b: StudentRecordListItem) {
    const key = (s: StudentRecordListItem) => ({ id: s.id, name: s.fullname, roll: s.profile?.rollNumber, className: s.profile?.class?.name, sectionName: s.profile?.section?.name, classId: s.profile?.classId, sectionId: s.profile?.sectionId });
    return compareStudentOrder(key(a), key(b));
}
/** Load the complete marks-entry roster before applying natural roll order. */
export async function loadMarksRoster(options: {
    classId: string;
    subjectId: string;
    parentClassId?: string | null;
}, getStudents = studentRecordsApi.getAll): Promise<StudentRecordListItem[]> {
    async function loadClass(classId: string) {
        const students: StudentRecordListItem[] = [];
        let offset = 0;
        while (true) {
            const response = await getStudents({
                sortBy: "classRoll",
                classId,
                subjectId: options.subjectId,
                status: "active",
                limit: 100,
                offset,
            });
            const items = response.items ?? [];
            students.push(...items);
            offset += items.length;
            if (offset >= response.pagination.total)
                break;
            if (items.length === 0) {
                throw new Error("Incomplete marks-entry roster");
            }
        }
        return students;
    }
    let students = await loadClass(options.classId);
    if (students.length === 0 && options.parentClassId) {
        students = await loadClass(options.parentClassId);
    }
    return students.sort(compareStudents);
}
