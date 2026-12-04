import { CourseSystem, periodsPerYearBySystem } from "@/hooks/useCourses";

export const courseSystemLabels: Record<CourseSystem, string> = {
  annual: "Annual",
  semester: "Semester",
  trimester: "Trimester",
};

const levelLabelBySystem: Record<CourseSystem, string> = {
  annual: "Year",
  semester: "Semester",
  trimester: "Trimester",
};

/** Default level names a course of this system/duration will generate, e.g. ["Year 1", "Year 2", "Year 3"]. */
export function generateDefaultLevelNames(system: CourseSystem, durationYears: number): string[] {
  const totalLevels = durationYears * periodsPerYearBySystem[system];
  const label = levelLabelBySystem[system];
  return Array.from({ length: totalLevels }, (_, i) => `${label} ${i + 1}`);
}
