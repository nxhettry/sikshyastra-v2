"use client";

import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { ClassSchema, ClassSchemaType } from "@/service/class/schema";
import { classApi } from "@/service/class/api";
import { useClasses } from "@/hooks/useClass";
import { useBatches } from "@/hooks/useBatch";
import { useAcademicYears } from "@/hooks/useAcademicYears";
import { Loader2, School, Layers, Plus, X } from "lucide-react";

interface ClassDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  initialSectionMode?: boolean;
  initialParentClassId?: string;
  initialAcademicYear?: string;
  initialBatchId?: string;
  editData?: {
    _id: string;
    name: string;
    grade: string;
    academicYear: string;
    batchId?:
      | string
      | { _id: string; name?: string; academicYear?: string }
      | null;
    capacity: number;
    classTeacher?: string | { _id: string };
    description?: string;
    parentClass?: string | { _id: string } | null;
    isActive: boolean;
  };
}

const GRADE_VALUES: ClassSchemaType["grade"][] = [
  "first_year",
  "second_year",
  "third_year",
  "fourth_year",
];

const normalizeGrade = (grade: unknown): ClassSchemaType["grade"] => {
  if (
    typeof grade === "string" &&
    GRADE_VALUES.includes(grade as ClassSchemaType["grade"])
  ) {
    return grade as ClassSchemaType["grade"];
  }
  return "first_year";
};

const dedupNames = (names: string[]): string[] => {
  const seen = new Map<string, string>();
  for (const n of names) {
    const trimmed = n.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) seen.set(key, trimmed);
  }
  return Array.from(seen.values());
};

export function ClassDrawer({
  open,
  onOpenChange,
  onSuccess,
  initialSectionMode = false,
  initialParentClassId,
  initialAcademicYear,
  initialBatchId,
  editData,
}: ClassDrawerProps) {
  const [isSection, setIsSection] = useState(initialSectionMode);
  const isEditMode = !!editData;
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<ClassSchemaType>({
    resolver: zodResolver(ClassSchema),
    defaultValues: {
      name: "",
      grade: "first_year",
      academicYear: initialAcademicYear || "",
      batchId: initialBatchId || "",
      capacity: 40,
      classTeacher: "",
      description: "",
      parentClass: initialSectionMode ? initialParentClassId : undefined,
      isSection: initialSectionMode,
      isActive: true,
    },
  });

  const [bulkNames, setBulkNames] = useState<string[]>([""]);

  const watchIsActive = watch("isActive");
  const watchParentClass = watch("parentClass");
  const watchAcademicYear = watch("academicYear");
  const watchBatchId = watch("batchId");
  const watchGrade = watch("grade");

  const effectiveBulkNames = dedupNames(bulkNames);
  const bulkCount = !isEditMode ? effectiveBulkNames.length : 0;

  const addBulkField = () => setBulkNames((prev) => [...prev, ""]);
  const removeBulkField = (idx: number) =>
    setBulkNames((prev) => (prev.length === 1 ? prev : prev.filter((_, i) => i !== idx)));
  const updateBulkField = (idx: number, val: string) =>
    setBulkNames((prev) => prev.map((v, i) => (i === idx ? val : v)));

  const isParentMissing = isSection && !watchParentClass;

  // Keep hidden `name` field in sync so zodResolver passes in create mode (bulk inputs are unregistered)
  useEffect(() => {
    if (isEditMode) return;
    const firstValid = bulkNames.find((n) => n.trim()) || "";
    // Use a temp placeholder to satisfy min(1) when all empty; real emptiness is checked inside onSubmit
    setValue("name", firstValid || "tmp", { shouldValidate: false });
    if (firstValid) clearErrors("name");
  }, [bulkNames, isEditMode, setValue, clearErrors]);

  const { data: yearsData } = useAcademicYears();
  const academicYears = (yearsData?.data ?? []) as {
    _id: string;
    title: string;
  }[];

  const { data: batchesData, isLoading: loadingBatches } = useBatches({
    isActive: true,
  });

  const { data: classesData, isLoading: loadingClasses } = useClasses({
    isActive: true,
  });

  type ClassItem = {
    _id: string;
    name: string;
    grade: ClassSchemaType["grade"];
    academicYear: string;
    batchId?:
      | string
      | { _id: string; name: string; academicYear?: string }
      | null;
    parentClass?: string | { _id: string };
  };

  const batches = batchesData?.batches || [];
  const batchesForYear = batches.filter((batch) =>
    watchAcademicYear ? batch.academicYear === watchAcademicYear : true,
  );
  const canPickParentClass =
    Boolean(watchAcademicYear && watchBatchId) ||
    Boolean(initialParentClassId) ||
    Boolean(watchParentClass);

  const getBatchId = (batchId: ClassItem["batchId"]) => {
    if (!batchId) return "";
    return typeof batchId === "string" ? batchId : batchId._id;
  };

  const availableClasses = (classesData?.classes || []).filter((classItem) => {
    if (classItem.parentClass) return false;

    if (watchAcademicYear && classItem.academicYear !== watchAcademicYear) {
      return false;
    }

    if (watchBatchId && getBatchId(classItem.batchId) !== watchBatchId) {
      return false;
    }

    return true;
  });

  useEffect(() => {
    if (!open) {
      reset({
        name: "",
        grade: "first_year",
        academicYear: initialAcademicYear || "",
        batchId: initialBatchId || "",
        capacity: 40,
        classTeacher: "",
        description: "",
        parentClass: initialSectionMode ? initialParentClassId : undefined,
        isSection: initialSectionMode,
        isActive: true,
      });
      setIsSection(initialSectionMode);
      setBulkNames([""]);
      return;
    }

    if (editData) {
      const parentClassValue =
        typeof editData.parentClass === "object" && editData.parentClass?._id
          ? editData.parentClass._id
          : typeof editData.parentClass === "string"
            ? editData.parentClass
            : undefined;
      const hasParent = Boolean(parentClassValue);

      reset({
        name: editData.name || "",
        grade: normalizeGrade(editData.grade),
        academicYear: editData.academicYear || "",
        batchId:
          typeof editData.batchId === "object" && editData.batchId?._id
            ? editData.batchId._id
            : typeof editData.batchId === "string"
              ? editData.batchId
              : "",
        capacity: editData.capacity || 40,
        classTeacher:
          typeof editData.classTeacher === "object" &&
          editData.classTeacher?._id
            ? editData.classTeacher._id
            : typeof editData.classTeacher === "string"
              ? editData.classTeacher
              : "",
        description: editData.description || "",
        parentClass: parentClassValue,
        isSection: hasParent,
        isActive: editData.isActive ?? true,
      });
      setIsSection(hasParent);
      setBulkNames([editData.name || ""]);
      return;
    }

    reset({
      name: "",
      grade: "first_year",
      academicYear: initialAcademicYear || "",
      batchId: initialBatchId || "",
      capacity: 40,
      classTeacher: "",
      description: "",
      parentClass: initialSectionMode ? initialParentClassId : undefined,
      isSection: initialSectionMode,
      isActive: true,
    });
    setIsSection(initialSectionMode);
    setBulkNames([""]);
  }, [
    editData,
    initialAcademicYear,
    initialBatchId,
    initialParentClassId,
    initialSectionMode,
    open,
    reset,
  ]);

  useEffect(() => {
    if (!open || !watchBatchId || isSection) return;

    const selectedBatch = batches.find((batch) => batch._id === watchBatchId);
    if (!selectedBatch) return;

    if (selectedBatch.academicYear === watchAcademicYear) return;

    setValue("academicYear", selectedBatch.academicYear, {
      shouldDirty: true,
      shouldValidate: true,
    });
  }, [batches, isSection, open, setValue, watchAcademicYear, watchBatchId]);

  useEffect(() => {
    if (!open || !watchBatchId) return;

    const stillValid = batchesForYear.some(
      (batch) => batch._id === watchBatchId,
    );
    if (stillValid) return;

    setValue("batchId", "", {
      shouldDirty: true,
      shouldValidate: true,
    });
  }, [batchesForYear, open, setValue, watchBatchId]);

  useEffect(() => {
    if (!open || !isSection || !watchParentClass) return;

    const parentClass = availableClasses.find(
      (classItem) => classItem._id === watchParentClass,
    );

    if (!parentClass) return;

    const nextBatchId = getBatchId(parentClass.batchId);
    const nextGrade = normalizeGrade(parentClass.grade);
    const nextAcademicYear = parentClass.academicYear;

    if (nextBatchId && nextBatchId !== watchBatchId) {
      setValue("batchId", nextBatchId, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }

    if (nextGrade && nextGrade !== watchGrade) {
      setValue("grade", nextGrade, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }

    if (nextAcademicYear && nextAcademicYear !== watchAcademicYear) {
      setValue("academicYear", nextAcademicYear, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
  }, [
    availableClasses,
    isSection,
    open,
    setValue,
    watchAcademicYear,
    watchBatchId,
    watchGrade,
    watchParentClass,
  ]);

  const onSubmit = async (data: ClassSchemaType) => {
    try {
      const submitData = {
        ...data,
        isSection,
      };

      if (isEditMode) {
        if (!editData._id) {
          throw new Error("Class ID is missing for update operation");
        }

        await classApi.update(editData._id, submitData);
        toast.success("Class updated successfully!", {
          description: `${data.name} - ${data.academicYear}`,
        });
      } else {
        if (isSection && !watchParentClass) {
          toast.error("Parent class is required", {
            description: "Select a parent class before creating sections. No records were created.",
          });
          return;
        }
        const rawNames = bulkNames.map((n) => n.trim()).filter(Boolean);
        const names = dedupNames(rawNames);

        if (names.length === 0) {
          toast.error("Please enter at least one valid name");
          return;
        }

        if (rawNames.length !== names.length) {
          toast.error("Duplicate names detected", {
            description: "Remove duplicate entries. No records were created (all-or-nothing).",
          });
          return;
        }

        // per-name length validation (backend allows 50)
        const tooLong = names.filter((n) => n.length > 50);
        if (tooLong.length > 0) {
          toast.error("Some names are too long", {
            description: `${tooLong.join(", ")} exceeds 50 characters. No records were created.`,
          });
          return;
        }

        if (names.length === 1) {
          await classApi.create({ ...submitData, name: names[0] });
          const label = isSection ? "Section" : "Class";
          toast.success(`${label} created successfully!`, {
            description: `${names[0]} - ${data.academicYear}`,
          });
        } else {
          // all-or-nothing bulk — server transaction, unlimited count
          const result: any = await classApi.createMany({
            ...submitData,
            names,
            name: names[0],
          } as any);
          const count = result?.data?.count ?? result?.count ?? names.length;
          const label = isSection ? "Sections" : "Classes";
          toast.success(`${count} ${label} created successfully!`, {
            description: names.join(", "),
          });
        }
      }

      await queryClient.invalidateQueries({ queryKey: ["classes"] });

      reset();
      setBulkNames([""]);
      setIsSection(false);
      onOpenChange(false);

      if (onSuccess) {
        onSuccess();
      }
    } catch (error: any) {
      console.error("Error creating class:", error);
      const apiMsg =
        error?.response?.data?.message ||
        error?.data?.message ||
        error?.message;
      const apiDetails = error?.response?.data?.error || error?.data?.error;
      const detailText =
        apiDetails && typeof apiDetails === "object" && (apiDetails.conflicts || apiDetails.duplicates)
          ? `${apiDetails.conflicts ? `Conflicts: ${apiDetails.conflicts.join(", ")}` : ""}${apiDetails.duplicates ? ` Duplicates: ${apiDetails.duplicates.join(", ")}` : ""}`.trim()
          : undefined;
      toast.error("Failed to create", {
        description: detailText || apiMsg || "An unexpected error occurred. No records were created (all-or-nothing).",
      });
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="h-[90vh] rounded-t-4xl border-0 p-0 overflow-hidden dark:bg-gray-950"
      >
        <div className="h-full overflow-y-auto">
          <SheetHeader className="sticky top-0 bg-white dark:bg-gray-950 z-10 px-6 pt-6 pb-4 border-b dark:border-gray-800">
            <div className="w-12 h-1.5 bg-gray-300 dark:bg-gray-700 rounded-full mx-auto mb-4"></div>
            <SheetTitle className="text-2xl font-bold dark:text-gray-100">
              {isEditMode
                ? `Edit ${isSection ? "Section" : "Class"}`
                : isSection
                  ? "Create Section"
                  : "Create Class"}
            </SheetTitle>
            <SheetDescription>
              {isEditMode
                ? `Update ${isSection ? "section" : "class"} information`
                : isSection
                  ? "Add a new section under an existing class"
                  : "Add a new class to the system"}
            </SheetDescription>
          </SheetHeader>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="px-6 py-6 space-y-6"
          >
            {/* Section/Class Selection */}
            <div className="space-y-3">
              <Label className="text-base font-semibold dark:text-gray-200">
                What would you like to create?{" "}
                <span className="text-red-500">*</span>
              </Label>
              <div className="grid grid-cols-2 gap-3">
                {/* Main Class Option */}
                <button
                  type="button"
                  onClick={() => {
                    setIsSection(false);
                    setValue("parentClass", undefined);
                  }}
                  className={`relative p-4 rounded-xl border-2 transition-all text-left ${
                    !isSection
                      ? "border-purple-500 bg-purple-50 dark:bg-purple-900/30 shadow-md"
                      : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <div
                        className={`p-2 rounded-lg ${
                          !isSection
                            ? "bg-purple-500 text-white"
                            : "bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400"
                        }`}
                      >
                        <School className="h-5 w-5" />
                      </div>
                      <h3
                        className={`font-semibold ${
                          !isSection
                            ? "text-purple-700 dark:text-purple-300"
                            : "text-gray-700 dark:text-gray-300"
                        }`}
                      >
                        Main Class
                      </h3>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      Create a primary class for the selected batch
                    </p>
                  </div>
                  {!isSection && (
                    <div className="absolute top-2 right-2">
                      <Badge className="bg-purple-500 text-white text-xs">
                        Selected
                      </Badge>
                    </div>
                  )}
                </button>

                {/* Section Option */}
                <button
                  type="button"
                  onClick={() => {
                    setIsSection(true);
                  }}
                  className={`relative p-4 rounded-xl border-2 transition-all text-left ${
                    isSection
                      ? "border-blue-500 bg-blue-50 dark:bg-blue-900/30 shadow-md"
                      : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <div
                        className={`p-2 rounded-lg ${
                          isSection
                            ? "bg-blue-500 text-white"
                            : "bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400"
                        }`}
                      >
                        <Layers className="h-5 w-5" />
                      </div>
                      <h3
                        className={`font-semibold ${
                          isSection
                            ? "text-blue-700 dark:text-blue-300"
                            : "text-gray-700 dark:text-gray-300"
                        }`}
                      >
                        Section
                      </h3>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      Create a section under an existing class
                    </p>
                  </div>
                  {isSection && (
                    <div className="absolute top-2 right-2">
                      <Badge className="bg-blue-500 text-white text-xs">
                        Selected
                      </Badge>
                    </div>
                  )}
                </button>
              </div>
            </div>

            {/* Parent Class (only if section) */}
            {isSection && (
              <div className="space-y-2">
                <Label
                  htmlFor="parentClass"
                  className="text-base font-semibold dark:text-gray-200"
                >
                  Parent Class <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={watchParentClass}
                  onValueChange={(value) => setValue("parentClass", value)}
                  disabled={loadingClasses || !canPickParentClass}
                >
                  <SelectTrigger className="h-12 rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100">
                    <SelectValue
                      placeholder={
                        canPickParentClass
                          ? "Select parent class"
                          : "Select academic year and batch first"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {!canPickParentClass ? (
                      <div className="px-4 py-2 text-sm text-gray-500">
                        Select academic year and batch first
                      </div>
                    ) : loadingClasses ? (
                      <div className="flex items-center justify-center py-4">
                        <Loader2 className="h-4 w-4 animate-spin" />
                      </div>
                    ) : availableClasses.length === 0 ? (
                      <div className="px-4 py-2 text-sm text-gray-500">
                        No main classes found for selected year and batch
                      </div>
                    ) : (
                      availableClasses.map((classItem) => (
                        <SelectItem key={classItem._id} value={classItem._id}>
                          {classItem.name} - {classItem.academicYear}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                {isParentMissing && !errors.parentClass && (
                  <p className="text-sm text-red-500">Parent class is required when creating a section</p>
                )}
                {errors.parentClass && (
                  <p className="text-sm text-red-500">
                    {errors.parentClass.message}
                  </p>
                )}
              </div>
            )}

            {/* Class/Section Name(s) - bulk via add button */}
            {isEditMode ? (
              <div className="space-y-2">
                <Label
                  htmlFor="name"
                  className="text-base font-semibold dark:text-gray-200"
                >
                  {isSection ? "Section" : "Class"} Name{" "}
                  <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="name"
                  {...register("name")}
                  placeholder={isSection ? "e.g., Section A" : "e.g., Class 1"}
                  className="h-12 rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
                />
                {errors.name && (
                  <p className="text-sm text-red-500">{errors.name.message}</p>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-base font-semibold dark:text-gray-200">
                    {isSection ? "Section" : "Class"} Name(s){" "}
                    <span className="text-red-500">*</span>
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addBulkField}
                    className="h-8 gap-1 rounded-full"
                  >
                    <Plus className="h-4 w-4" /> Add {isSection ? "Section" : "Class"}
                  </Button>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Click + to add more {isSection ? "sections" : "classes"}. Each row creates one {isSection ? "section" : "class"} with the same year/batch/grade. All-or-nothing, no limit.
                </p>
                <div className="space-y-2">
                  {bulkNames.map((val, idx) => (
                    <div key={idx} className="flex gap-2 items-center">
                      <Input
                        value={val}
                        onChange={(e) => updateBulkField(idx, e.target.value)}
                        placeholder={
                          isSection
                            ? `e.g., Section ${String.fromCharCode(65 + idx)}`
                            : `e.g., Class ${idx + 1}`
                        }
                        className="h-12 rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100 flex-1"
                      />
                      {bulkNames.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeBulkField(idx)}
                          className="h-10 w-10 shrink-0 rounded-full"
                          aria-label="Remove"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
                {bulkCount > 1 && (
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {bulkCount} {isSection ? "sections" : "classes"} will be created together.
                  </p>
                )}
              </div>
            )}

            {/* Academic Year */}
            <div className="space-y-2">
              <Label
                htmlFor="academicYear"
                className="text-base font-semibold dark:text-gray-200"
              >
                Academic Year <span className="text-red-500">*</span>
              </Label>
              <Select
                value={watchAcademicYear || undefined}
                onValueChange={(value) => {
                  setValue("academicYear", value, { shouldValidate: true });
                  if (!isSection || !watchParentClass) {
                    setValue("batchId", "", { shouldValidate: true });
                  }
                }}
                disabled={isSection && Boolean(watchParentClass)}
              >
                <SelectTrigger className="h-12 rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100">
                  <SelectValue placeholder="Select academic year" />
                </SelectTrigger>
                <SelectContent>
                  {academicYears.map((year) => (
                    <SelectItem key={year._id} value={year.title}>
                      {year.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.academicYear && (
                <p className="text-sm text-red-500">
                  {errors.academicYear.message}
                </p>
              )}
            </div>

            {/* Batch */}
            <div className="space-y-2">
              <Label
                htmlFor="batchId"
                className="text-base font-semibold dark:text-gray-200"
              >
                Batch <span className="text-red-500">*</span>
              </Label>
              <Select
                value={watchBatchId || undefined}
                onValueChange={(value) =>
                  setValue("batchId", value, { shouldValidate: true })
                }
                disabled={
                  loadingBatches ||
                  !watchAcademicYear ||
                  (isSection && Boolean(watchParentClass))
                }
              >
                <SelectTrigger className="h-12 rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100">
                  <SelectValue
                    placeholder={
                      !watchAcademicYear
                        ? "Select academic year first"
                        : loadingBatches
                          ? "Loading batches..."
                          : "Select batch"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {batchesForYear.map((batch) => (
                    <SelectItem key={batch._id} value={batch._id}>
                      {batch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.batchId && (
                <p className="text-sm text-red-500">{errors.batchId.message}</p>
              )}
            </div>

            {/* Capacity */}
            <div className="space-y-2">
              <Label
                htmlFor="capacity"
                className="text-base font-semibold dark:text-gray-200"
              >
                Capacity <span className="text-gray-400">(Optional)</span>
              </Label>
              <Input
                id="capacity"
                type="number"
                {...register("capacity", { valueAsNumber: true })}
                placeholder="40"
                min="1"
                max="100"
                className="h-12 rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
              />
              {errors.capacity && (
                <p className="text-sm text-red-500">
                  {errors.capacity.message}
                </p>
              )}
            </div>

            {/* Class Teacher */}
            <div className="space-y-2">
              <Label
                htmlFor="classTeacher"
                className="text-base font-semibold dark:text-gray-200"
              >
                Class Teacher ID{" "}
                <span className="text-gray-400">(Optional)</span>
              </Label>
              <Input
                id="classTeacher"
                {...register("classTeacher")}
                placeholder="Teacher ID (optional)"
                className="h-12 rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
              />
              {errors.classTeacher && (
                <p className="text-sm text-red-500">
                  {errors.classTeacher.message}
                </p>
              )}
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label
                htmlFor="description"
                className="text-base font-semibold dark:text-gray-200"
              >
                Description <span className="text-gray-400">(Optional)</span>
              </Label>
              <Textarea
                id="description"
                {...register("description")}
                placeholder="Brief description of the class..."
                className="min-h-[100px] rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100 resize-none"
              />
              {errors.description && (
                <p className="text-sm text-red-500">
                  {errors.description.message}
                </p>
              )}
            </div>

            {/* Is Active Toggle */}
            <div className="flex items-center justify-between p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900">
              <div className="space-y-0.5">
                <Label
                  htmlFor="isActive"
                  className="text-base font-semibold dark:text-gray-200"
                >
                  Active Status
                </Label>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Make this class available
                </p>
              </div>
              <Switch
                id="isActive"
                checked={watchIsActive}
                onCheckedChange={(checked) => setValue("isActive", checked)}
              />
            </div>

            {/* Submit Button */}
            <div className="pt-4 pb-8">
              <Button
                type="submit"
                disabled={isSubmitting || isParentMissing}
                className="w-full h-14 rounded-xl bg-black dark:bg-white hover:bg-gray-800 dark:hover:bg-gray-100 text-white dark:text-black font-semibold text-base disabled:opacity-60"
              >
                {isSubmitting
                  ? isEditMode
                    ? "Updating..."
                    : bulkCount > 1
                      ? `Creating ${bulkCount}...`
                      : "Creating..."
                  : isEditMode
                    ? "Update"
                    : bulkCount > 1
                      ? isSection
                        ? `Create ${bulkCount} Sections`
                        : `Create ${bulkCount} Classes`
                      : isSection
                        ? "Create Section"
                        : "Create Class"}
              </Button>
            </div>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
