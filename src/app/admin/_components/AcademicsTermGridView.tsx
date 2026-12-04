"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpCircle, CalendarRange, GraduationCap, Loader2, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAcademicYearContext } from "@/hooks/useAcademicYearContext";
import { useCourses } from "@/hooks/useCourses";
import { PlacementCell, useTermGrid } from "@/hooks/usePlacements";
import { usePermission } from "@/hooks/usePermission";
import { RolloverWizardDialog } from "./RolloverWizardDialog";

type CourseLevel = { id: string; name: string };
type CourseHeading = { id: string; title: string; levels: CourseLevel[] };

/**
 * Academics, read through the selected year and term: every level of every
 * course, and which batch is sitting there right now with how many students.
 *
 * The level is permanent structure ("BIT Year 2"); the batch moving through
 * it is what changes each year, so a level with no batch this term is shown
 * as empty rather than hidden — that emptiness is the thing a principal
 * needs to notice before a rollover.
 */
export function AcademicsTermGridView() {
  const router = useRouter();
  const { selectedYear, selectedTerm, isLoading: isLoadingYear } = useAcademicYearContext();
  const { data: courses = [], isLoading: isLoadingCourses } = useCourses();
  const { data: grid, isLoading: isLoadingGrid } = useTermGrid(selectedTerm?.id ?? null);
  const { has } = usePermission();
  const canPromote = has("students:promote");

  const [rolloverCourse, setRolloverCourse] = useState<{ id: string; title: string } | null>(null);

  const activeCourses = useMemo<CourseHeading[]>(
    () =>
      courses
        .filter((course) => course.isActive)
        .map((course) => ({
          id: course.id,
          title: course.title,
          levels: course.classes
            .filter((level) => level.isActive)
            .map((level) => ({ id: level.id, name: level.name })),
        })),
    [courses],
  );

  // One pass over the term's cells, keyed by level, so each level's lookup
  // below is O(1) rather than a scan per level.
  const cellsByLevel = useMemo(() => {
    const map = new Map<string, PlacementCell[]>();
    for (const cell of grid?.cells ?? []) {
      const existing = map.get(cell.classId);
      if (existing) existing.push(cell);
      else map.set(cell.classId, [cell]);
    }
    return map;
  }, [grid]);

  const openRoster = useCallback(
    (classId: string) => router.push(`/admin/class/${classId}/students`),
    [router],
  );

  const openSubjects = useCallback(
    (classId: string) => router.push(`/admin/class/${classId}/subjects`),
    [router],
  );

  const closeRollover = useCallback((next: boolean) => !next && setRolloverCourse(null), []);

  if (isLoadingYear || isLoadingCourses) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  if (!selectedYear) {
    return (
      <EmptyState
        icon={<CalendarRange className="mx-auto mb-2 h-12 w-12 text-gray-400" />}
        title="No academic year set up yet."
        hint="A principal can add one from Settings → Academic Years."
      />
    );
  }

  if (activeCourses.length === 0) {
    return (
      <EmptyState
        icon={<GraduationCap className="mx-auto mb-2 h-12 w-12 text-gray-400" />}
        title="No courses configured yet."
        hint="A principal can add one from Settings → Academic Structure."
      />
    );
  }

  return (
    <div className="space-y-6">
      {activeCourses.map((course) => (
        <div key={course.id}>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">{course.title}</h3>
            {canPromote && (
              <Button
                variant="ghost"
                size="sm"
                className="gap-1.5 text-gray-500 hover:text-emerald-600"
                onClick={() => setRolloverCourse({ id: course.id, title: course.title })}
              >
                <ArrowUpCircle className="h-4 w-4" />
                Rollover
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {course.levels.map((level) => (
              <LevelCard
                key={level.id}
                levelId={level.id}
                levelName={level.name}
                cells={cellsByLevel.get(level.id) ?? []}
                isLoading={isLoadingGrid}
                onOpenSubjects={openSubjects}
                onOpenRoster={openRoster}
              />
            ))}
          </div>
        </div>
      ))}

      {rolloverCourse && (
        <RolloverWizardDialog
          courseId={rolloverCourse.id}
          courseTitle={rolloverCourse.title}
          open={Boolean(rolloverCourse)}
          onOpenChange={closeRollover}
        />
      )}
    </div>
  );
}

function LevelCard({
  levelId,
  levelName,
  cells,
  isLoading,
  onOpenSubjects,
  onOpenRoster,
}: {
  levelId: string;
  levelName: string;
  cells: PlacementCell[];
  isLoading: boolean;
  onOpenSubjects: (classId: string) => void;
  onOpenRoster: (classId: string) => void;
}) {
  const totalStudents = useMemo(
    () => cells.reduce((sum, cell) => sum + cell.studentCount, 0),
    [cells],
  );

  return (
    <Card
      onClick={() => onOpenSubjects(levelId)}
      className="flex cursor-pointer flex-col gap-3 p-4 transition-colors hover:border-emerald-400 hover:shadow-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="truncate font-medium">{levelName}</span>
        {isLoading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-gray-400" />
        ) : (
          <Badge variant="outline" className="shrink-0 text-xs">
            {totalStudents} {totalStudents === 1 ? "student" : "students"}
          </Badge>
        )}
      </div>

      {cells.length === 0 ? (
        <p className="text-xs text-gray-400">
          {isLoading ? " " : "No batch placed here this term"}
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {cells.map((cell) => (
            <Badge
              key={cell.id}
              variant="secondary"
              className="gap-1 text-xs font-normal"
              title={`${cell.batchName} — ${cell.studentCount} student(s)`}
            >
              {cell.batchName}
              <span className="text-gray-500">{cell.studentCount}</span>
            </Badge>
          ))}
        </div>
      )}

      <Button
        variant="outline"
        size="sm"
        className="h-7 w-fit gap-1.5 text-xs"
        onClick={(e) => {
          e.stopPropagation();
          onOpenRoster(levelId);
        }}
      >
        <Users className="h-3.5 w-3.5" />
        Students
      </Button>
    </Card>
  );
}

function EmptyState({ icon, title, hint }: { icon: React.ReactNode; title: string; hint: string }) {
  return (
    <div className="rounded-lg border border-dashed border-gray-300 bg-white py-14 text-center dark:border-gray-700 dark:bg-gray-800">
      {icon}
      <p className="text-gray-500">{title}</p>
      <p className="mt-1 text-sm text-gray-400">{hint}</p>
    </div>
  );
}
