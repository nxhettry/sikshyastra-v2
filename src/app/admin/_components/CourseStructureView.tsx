"use client";

import { useMemo, useState } from "react";
import { Plus, Loader2, GraduationCap, Check, Star, AlertCircle } from "lucide-react";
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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
import { usePermission } from "@/hooks/usePermission";
import { useAutoBilling } from "@/hooks/useAutoBilling";
import {
  useCourses,
  useCreateCourse,
  useUpdateCourse,
  useDeleteCourse,
  type Course,
  type CourseSystem,
} from "@/hooks/useCourses";
import { courseSystemLabels, generateDefaultLevelNames } from "@/lib/course/level-names";
import { CourseLevelChip } from "./CourseLevelChip";
import { CourseBillingDefaults } from "./course-session/CourseBillingDefaults";
import { CourseFeeSetup } from "./course-session/CourseFeeSetup";
import { useCourseFeeSetup } from "./course-session/useCourseFeeSetup";
import { toast } from "sonner";

type CourseFormErrors = Partial<Record<"title" | "durationYears" | "general", string>>;

type MutationErrorWithDetails = Error & {
  details?: Array<{ field?: string; message: string }>;
};

export function CourseStructureView() {
  const { has: hasPermission } = usePermission();
  const canManage = hasPermission("classes:manage");
  const autoBilling = useAutoBilling();

  const { data: courses = [], isLoading } = useCourses();
  const createMutation = useCreateCourse();
  const updateMutation = useUpdateCourse();
  const deleteMutation = useDeleteCourse();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [durationYears, setDurationYears] = useState("3");
  const [system, setSystem] = useState<CourseSystem>("annual");
  const [levelNameOverrides, setLevelNameOverrides] = useState<Record<number, string>>({});
  const [isDefault, setIsDefault] = useState(false);
  const [formErrors, setFormErrors] = useState<CourseFormErrors>({});
  const fees = useCourseFeeSetup();

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [courseToDelete, setCourseToDelete] = useState<Course | null>(null);

  const parsedDuration = Number(durationYears);
  const validDuration = Number.isInteger(parsedDuration) && parsedDuration >= 1 && parsedDuration <= 20;

  // Live preview of the classes this course will create — this is the
  // entire point of the simple form: the Principal never types class names
  // by hand, they just see what will be generated and can rename a level
  // here before saving.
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
    setFormErrors({});
    fees.reset();
  };

  const mapIssuesToFormErrors = (
    issues: Array<{ field?: string; message: string }>,
  ): CourseFormErrors => {
    const nextErrors: CourseFormErrors = {};
    for (const issue of issues) {
      const field = issue.field as keyof CourseFormErrors | undefined;
      if (field && !nextErrors[field]) {
        nextErrors[field] = issue.message;
        continue;
      }
      if (!nextErrors.general) nextErrors.general = issue.message;
    }
    return nextErrors;
  };

  const handleCreateSubmit = async () => {
    setFormErrors({});

    const nextErrors: CourseFormErrors = {
      title: title.trim() ? undefined : "Name is required",
      durationYears: validDuration ? undefined : "Enter a whole number between 1 and 20",
    };
    if (autoBilling && fees.error) nextErrors.general = fees.error;
    if (nextErrors.title || nextErrors.durationYears || nextErrors.general) {
      setFormErrors(nextErrors);
      toast.error(
        nextErrors.title || nextErrors.durationYears || nextErrors.general || "Please fill all required fields",
      );
      return;
    }

    try {
      await createMutation.mutateAsync({
        title: title.trim(),
        durationYears: parsedDuration,
        system,
        levelNames: previewLevelNames,
        isDefault,
        ...(autoBilling && fees.payload()),
      });
      toast.success(`"${title.trim()}" created with ${previewLevelNames.length} classes`);
      setDrawerOpen(false);
      resetForm();
    } catch (e) {
      const error = e as MutationErrorWithDetails;
      const mapped = error.details?.length
        ? mapIssuesToFormErrors(error.details)
        : { general: error.message || "Failed to create course" };
      setFormErrors(mapped);
      toast.error(mapped.general || Object.values(mapped).find(Boolean) || "Failed to create course");
    }
  };

  const handleToggleDefault = async (course: Course) => {
    try {
      await updateMutation.mutateAsync({ id: course.id, data: { isDefault: !course.isDefault } });
      toast.success(course.isDefault ? "Default unset" : `"${course.title}" set as default`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update course");
    }
  };

  const openDeleteDialog = (course: Course) => {
    setCourseToDelete(course);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!courseToDelete) return;
    try {
      await deleteMutation.mutateAsync(courseToDelete.id);
      toast.success("Course deleted");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete course");
    } finally {
      setDeleteDialogOpen(false);
      setCourseToDelete(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Academic Structure</h3>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Define each program your school runs — its name, duration and system. Its classes
            (Year 1, Year 2, …) are created automatically.
          </p>
        </div>

        {canManage && (
          <Button onClick={() => setDrawerOpen(true)} className="gap-2 shrink-0">
            <Plus className="h-4 w-4" />
            Add Course
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
        </div>
      ) : courses.length === 0 ? (
        <div className="text-center py-10 bg-white dark:bg-gray-800 rounded-lg border border-dashed border-gray-300 dark:border-gray-700">
          <GraduationCap className="mx-auto h-12 w-12 text-gray-400 mb-2" />
          <p className="text-gray-500">No courses configured yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.map((course) => (
            <Card key={course.id} className="p-5 flex flex-col gap-3">
              <div className="flex justify-between items-start gap-2">
                <div className="min-w-0">
                  <h4 className="font-bold truncate">{course.title}</h4>
                  <p className="text-sm text-gray-500">
                    {course.durationYears ?? "—"} year{course.durationYears === 1 ? "" : "s"} ·{" "}
                    {courseSystemLabels[course.promotionCadence as CourseSystem] ?? course.levelUnit}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  {course.isDefault && (
                    <Badge variant="default" className="bg-emerald-500 text-white border-transparent">
                      Default
                    </Badge>
                  )}
                  {!course.isActive && <Badge variant="secondary">Inactive</Badge>}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-gray-100 dark:border-gray-800">
                {course.classes.map((level) => (
                  <CourseLevelChip key={level.id} courseId={course.id} level={level} canManage={canManage} />
                ))}
              </div>

              {autoBilling && (
                <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
                  <CourseBillingDefaults course={course} canManage={canManage} />
                </div>
              )}

              {canManage && (
                <div className="flex items-center gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 flex-1 gap-1.5"
                    disabled={updateMutation.isPending}
                    onClick={() => handleToggleDefault(course)}
                  >
                    <Star className="h-3.5 w-3.5" />
                    {course.isDefault ? "Unset default" : "Set default"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950"
                    disabled={course.isDefault}
                    title={course.isDefault ? "Unset default before deleting" : undefined}
                    onClick={() => openDeleteDialog(course)}
                  >
                    Delete
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {!canManage && (
        <div className="flex items-start gap-2 text-sm text-gray-500 dark:text-gray-400">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <p>You have read-only access. Contact a principal to add or change courses.</p>
        </div>
      )}

      <Sheet open={drawerOpen} onOpenChange={(open) => { setDrawerOpen(open); if (!open) resetForm(); }}>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto p-6 sm:p-8">
          <SheetHeader className="px-0 pt-0 pb-2">
            <SheetTitle>New Course</SheetTitle>
            <SheetDescription>
              Enter the name, duration and system — its classes are generated for you below.
            </SheetDescription>
          </SheetHeader>
          <div className="mt-4 space-y-6 pb-20">
            {formErrors.general && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {formErrors.general}
              </div>
            )}

            <div className="space-y-2">
              <Label>Course Name *</Label>
              <Input
                placeholder="e.g. BIT, CSIT, Grades 1-12"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setFormErrors((prev) => ({ ...prev, title: undefined, general: undefined }));
                }}
              />
              {formErrors.title && <p className="text-xs text-red-500">{formErrors.title}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Duration (years) *</Label>
                <Input
                  type="number"
                  min={1}
                  max={20}
                  placeholder="3"
                  value={durationYears}
                  onChange={(e) => {
                    setDurationYears(e.target.value);
                    setLevelNameOverrides({});
                    setFormErrors((prev) => ({ ...prev, durationYears: undefined, general: undefined }));
                  }}
                />
                {formErrors.durationYears && <p className="text-xs text-red-500">{formErrors.durationYears}</p>}
              </div>

              <div className="space-y-2">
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
              <div className="space-y-2">
                <Label>Classes to be created ({previewLevelNames.length})</Label>
                <p className="text-xs text-gray-500">
                  Rename any of these now, or later from the course card.
                </p>
                <div className="space-y-1.5">
                  {previewLevelNames.map((name, i) => (
                    <Input
                      key={i}
                      value={name}
                      onChange={(e) =>
                        setLevelNameOverrides((prev) => ({ ...prev, [i]: e.target.value }))
                      }
                      className="h-8 text-sm"
                    />
                  ))}
                </div>
              </div>
            )}

            {autoBilling && (
              <CourseFeeSetup
                yearTitle={fees.yearTitle}
                session={fees.session}
                onSessionChange={fees.setSession}
              />
            )}

            <div className="pt-4 border-t flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Set as Default</Label>
                <p className="text-xs text-gray-500 text-muted-foreground">
                  New batches use this course unless another is chosen.
                </p>
              </div>
              <Switch checked={isDefault} onCheckedChange={setIsDefault} />
            </div>

            <div className="pt-6">
              <Button onClick={handleCreateSubmit} className="w-full" disabled={createMutation.isPending}>
                {createMutation.isPending ? (
                  <Loader2 className="animate-spin h-4 w-4 mr-2" />
                ) : (
                  <Check className="h-4 w-4 mr-2" />
                )}
                Save Course
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Course</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{courseToDelete?.title}&quot;? This cannot be
              undone, and will fail if any classes or batches still use it.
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
