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
