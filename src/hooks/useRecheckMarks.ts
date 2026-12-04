import { useQuery } from "@tanstack/react-query";
import { examApi } from "@/service/exam/api";
import { studentRecordsApi, type StudentRecordListItem } from "@/service/student-records/api";

type SectionRef = { id: string; parentClassId?: string };

const ROSTER_PAGE_SIZE = 100;

async function loadRoster(section: SectionRef) {
  const students = new Map<string, StudentRecordListItem>();
  // Support both parent-class profiles and older profiles assigned directly to a section.
  for (const classId of new Set([section.parentClassId || section.id, section.id])) {
    let offset = 0;
    while (true) {
      const page = await studentRecordsApi.getAll({ classId, status: "active", sortBy: "classRoll", limit: ROSTER_PAGE_SIZE, offset });
      for (const student of page.items) {
        if (!section.parentClassId || student.profile?.sectionId === section.id || student.profile?.classId === section.id) {
          students.set(student.id, student);
        }
      }
      offset += page.items.length;
      if (page.items.length === 0 || offset >= page.pagination.total) break;
    }
  }
  return [...students.values()].sort((a, b) => {
    const rollA = a.profile?.rollNumber;
    const rollB = b.profile?.rollNumber;
    if (!rollA && rollB) return 1;
    if (rollA && !rollB) return -1;
    return (rollA || "").localeCompare(rollB || "", undefined, { numeric: true }) || a.fullname.localeCompare(b.fullname);
  });
}

/** Roster, entered results and symbol numbers for one exam section/subject. Always refetched so the review is current. */
export function useRecheckMarks(examId: string, section: SectionRef | undefined, subjectId: string) {
  return useQuery({
    queryKey: ["recheck-marks", examId, section?.id, subjectId],
    enabled: Boolean(section && subjectId),
    queryFn: async () => {
      if (!section) throw new Error("Select a section first.");
      const [roster, results, symbols] = await Promise.all([
        loadRoster(section),
        examApi.listResults(examId, { classSectionId: section.id, subjectId }),
        examApi.listSymbolNumbers(examId, section.id),
      ]);
      return { roster, results: results.items, symbols };
    },
    staleTime: 0,
  });
}
