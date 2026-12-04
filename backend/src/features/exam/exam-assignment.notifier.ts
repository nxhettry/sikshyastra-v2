import { pushService } from "../push-notification/push.service";
import { formatClassLabel, loadClassLabels, loadSubjectLabels } from "./exam-labels";

type NotifiableAssignment = {
  id: string;
  teacherId: string;
  classSectionId: string;
  subjectId: string;
};

type NoticeKind = "assigned" | "returned";

const COPY: Record<NoticeKind, { title: (subject: string) => string; body: string }> = {
  assigned: {
    title: (subject) => `Enter marks: ${subject}`,
    body: "Tap to open the marks entry form.",
  },
  returned: {
    title: (subject) => `Marks sent back: ${subject}`,
    body: "Review your entries and submit again.",
  },
};

const send = async (examTitle: string, assignments: NotifiableAssignment[], kind: NoticeKind) => {
  if (assignments.length === 0) return;
  const [classes, subjects] = await Promise.all([
    loadClassLabels([...new Set(assignments.map((a) => a.classSectionId))]),
    loadSubjectLabels([...new Set(assignments.map((a) => a.subjectId))]),
  ]);

  await Promise.all(
    assignments.map((assignment) => {
      const subject = subjects.get(assignment.subjectId)?.name ?? "Subject";
      const classLabel = formatClassLabel(classes.get(assignment.classSectionId));
      return pushService.sendToUsers([assignment.teacherId], {
        title: COPY[kind].title(subject),
        body: `${examTitle} · ${classLabel}. ${COPY[kind].body}`,
        url: `/grading?assignment=${assignment.id}`,
        tag: `exam-assignment-${assignment.id}`,
      });
    })
  );
};

// Fire-and-forget: a push failure must never fail the admin action that
// triggered it.
export const notifyAssignmentTeachers = (
  examTitle: string,
  assignments: NotifiableAssignment[],
  kind: NoticeKind
) => {
  send(examTitle, assignments, kind).catch((error) =>
    console.error("[exam] assignment push failed", error)
  );
};
