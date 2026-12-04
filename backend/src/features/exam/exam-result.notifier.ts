import { pushService } from "../push-notification/push.service";
import { examPrisma } from "./exam.repo";

const sendToStudents = async (
  examId: string,
  examTitle: string,
  studentIds: string[]
) => {
  if (studentIds.length === 0) return;

  const profiles = await examPrisma.studentProfile.findMany({
    where: {
      OR: [
        { id: { in: [...new Set(studentIds)] } },
        { userId: { in: [...new Set(studentIds)] } },
      ],
    },
    select: { userId: true },
  });
  const studentUserIds = [...new Set<string>(profiles.map((profile: any) => profile.userId))];
  if (studentUserIds.length === 0) return;

  await pushService.sendToUsers(studentUserIds, {
    title: "Exam results published",
    body: `${examTitle} results are now available in your student app.`,
    url: "/results",
    tag: `exam-results-${examId}`,
  });
};

export const notifyStudentsAboutPublishedResults = (
  examId: string,
  examTitle: string,
  studentIds: string[]
) => {
  sendToStudents(examId, examTitle, studentIds).catch((error) =>
    console.error("[exam] student result push failed", error)
  );
};
