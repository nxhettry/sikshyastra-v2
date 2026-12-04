"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Course, CourseSystem } from "../../api";
import { courseSystemLabels, generateDefaultLevelNames } from "@/lib/course/level-names";
import { CourseLevelChip } from "./CourseLevelChip";
import {
  useCreatePlatformCourse,
  useDeletePlatformCourse,
  usePlatformCourses,
  useUpdatePlatformCourse,
} from "./hooks";

export function CourseStructureTab({ schoolId }: { schoolId: string }) {
  const { data: courses = [], isLoading } = usePlatformCourses(schoolId);
  const createMutation = useCreatePlatformCourse(schoolId);
  const updateMutation = useUpdatePlatformCourse(schoolId);
  const deleteMutation = useDeletePlatformCourse(schoolId);

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [durationYears, setDurationYears] = useState("3");
  const [system, setSystem] = useState<CourseSystem>("annual");
  const [levelNameOverrides, setLevelNameOverrides] = useState<Record<number, string>>({});
  const [isDefault, setIsDefault] = useState(false);

  const [courseToDelete, setCourseToDelete] = useState<Course | null>(null);

  const parsedDuration = Number(durationYears);
  const validDuration = Number.isInteger(parsedDuration) && parsedDuration >= 1 && parsedDuration <= 20;

  const previewLevelNames = useMemo(() => {
    if (!validDuration) return [];
    const defaults = generateDefaultLevelNames(system, parsedDuration);
    return defaults.map((name, i) => levelNameOverrides[i] ?? name);
  }, [system, parsedDuration, validDuration, levelNameOverrides]);

  const resetForm = () => {
    setTitle("");
    setDurationYears("3");
    setSystem("annual");
    setLevelNameOverrides({});
    setIsDefault(false);
  };

  const onCreate = async () => {
    if (!title.trim() || !validDuration) {
      toast.error("Name and a duration between 1 and 20 years are required");
      return;
    }
    try {
      await createMutation.mutateAsync({
        title: title.trim(),
        durationYears: parsedDuration,
        system,
        levelNames: previewLevelNames,
        isDefault,
      });
      toast.success(`Course created with ${previewLevelNames.length} classes`);
      setCreateOpen(false);
      resetForm();
    } catch (error) {
      toast.error("Failed to create course", {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  const onToggleDefault = async (course: Course) => {
    try {
      await updateMutation.mutateAsync({ id: course.id, data: { isDefault: !course.isDefault } });
    } catch (error) {
      toast.error("Failed to update course", {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  const confirmDelete = async () => {
    if (!courseToDelete) return;
    try {
      await deleteMutation.mutateAsync(courseToDelete.id);
      toast.success("Course deleted");
    } catch (error) {
      toast.error("Failed to delete course", {
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setCourseToDelete(null);
    }
  };

  if (isLoading) return <p className="text-sm text-gray-500">Loading courses...</p>;

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog open={createOpen} onOpenChange={(open) => { setCreateOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button size="sm">Add course</Button>
          </DialogTrigger>
          <DialogContent className="max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>New course</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1">
                <Label>Name</Label>
                <Input placeholder="e.g. BIT, CSIT, Grades 1-12" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Duration (years)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={20}
                    value={durationYears}
                    onChange={(e) => {
                      setDurationYears(e.target.value);
                      setLevelNameOverrides({});
                    }}
                  />
                </div>
                <div className="space-y-1">
                  <Label>System</Label>
                  <Select
                    value={system}
                    onValueChange={(v) => {
                      setSystem(v as CourseSystem);
                      setLevelNameOverrides({});
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(courseSystemLabels).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {previewLevelNames.length > 0 && (
                <div className="space-y-1.5">
                  <Label>Classes to be created ({previewLevelNames.length})</Label>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {previewLevelNames.map((name, i) => (
                      <Input
                        key={i}
                        value={name}
                        onChange={(e) => setLevelNameOverrides((prev) => ({ ...prev, [i]: e.target.value }))}
                        className="h-8 text-sm"
                      />
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <Label>Set as default</Label>
                <Switch checked={isDefault} onCheckedChange={setIsDefault} />
              </div>
              <Button onClick={onCreate} disabled={createMutation.isPending} className="w-full">
                {createMutation.isPending ? "Creating..." : "Create"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {courses.map((course) => (
          <Card key={course.id} className="p-4 space-y-3">
            <div className="flex justify-between items-start gap-2">
              <div>
                <p className="font-semibold">{course.title}</p>
                <p className="text-xs text-gray-500">
                  {course.durationYears ?? "—"} year{course.durationYears === 1 ? "" : "s"} ·{" "}
                  {courseSystemLabels[course.promotionCadence as CourseSystem] ?? course.levelUnit}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                {course.isDefault && <Badge>Default</Badge>}
                {!course.isActive && <Badge variant="secondary">Inactive</Badge>}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-2 border-t">
              {course.classes.map((level) => (
                <CourseLevelChip key={level.id} schoolId={schoolId} courseId={course.id} level={level} />
              ))}
            </div>
            <div className="flex gap-2 pt-2 border-t">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                disabled={updateMutation.isPending}
                onClick={() => onToggleDefault(course)}
              >
                {course.isDefault ? "Unset default" : "Set default"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-red-600"
                disabled={course.isDefault}
                title={course.isDefault ? "Unset default before deleting" : undefined}
                onClick={() => setCourseToDelete(course)}
              >
                Delete
              </Button>
            </div>
          </Card>
        ))}
        {courses.length === 0 && <p className="text-sm text-gray-500">No courses configured yet.</p>}
      </div>

      <AlertDialog open={!!courseToDelete} onOpenChange={(open) => !open && setCourseToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete course</AlertDialogTitle>
            <AlertDialogDescription>
              Delete &quot;{courseToDelete?.title}&quot;? This fails if any classes or batches still
              use it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
