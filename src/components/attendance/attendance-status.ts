export const ATTENDANCE_STATUS_OPTIONS = ["present", "absent", "late", "halfday", "leave"] as const;

export type AttendanceStatusOption = (typeof ATTENDANCE_STATUS_OPTIONS)[number];

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatusOption, string> = {
  present: "Present",
  absent: "Absent",
  late: "Late",
  halfday: "Half Day",
  leave: "Leave",
};

export const ATTENDANCE_STATUS_BADGE_CLASS: Record<string, string> = {
  present: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
  absent: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
  late: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
  halfday: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
  leave: "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300",
  needs_review: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
};
