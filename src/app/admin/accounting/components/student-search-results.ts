import type {
  StudentAccountListItem,
  StudentBasicOption,
  StudentsListResponse,
} from "@/service/accounting/api";

export const STUDENT_SEARCH_MIN_LENGTH = 2;

export type StudentSearchResult =
  | {
      kind: "account";
      studentId: string;
      account: StudentAccountListItem;
    }
  | {
      kind: "student";
      studentId: string;
      student: StudentBasicOption;
    };

export function buildStudentSearchResults(
  data?: StudentsListResponse,
): StudentSearchResult[] {
  if (!data) {
    return [];
  }

  const accountStudentIds = new Set(
    data.accounts.map((account) => account.student._id),
  );

  return [
    ...data.accounts.map(
      (account): StudentSearchResult => ({
        kind: "account",
        studentId: account.student._id,
        account,
      }),
    ),
    ...data.students
      .filter((student) => !accountStudentIds.has(student._id))
      .map(
        (student): StudentSearchResult => ({
          kind: "student",
          studentId: student._id,
          student,
        }),
      ),
  ];
}
