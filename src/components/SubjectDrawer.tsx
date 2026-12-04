"use client";

import { useEffect } from "react";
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
import { toast } from "sonner";
import { SubjectSchema, SubjectSchemaType } from "@/service/subject/schema";
import { subjectApi } from "@/service/subject/api";

const categories = [
  { value: "core", label: "Core" },
  { value: "elective", label: "Elective" },
  { value: "language", label: "Language" },
  { value: "science", label: "Science" },
  { value: "mathematics", label: "Mathematics" },
  { value: "social_studies", label: "Social Studies" },
  { value: "arts", label: "Arts" },
  { value: "physical_education", label: "Physical Education" },
  { value: "computer_science", label: "Computer Science" },
  { value: "vocational", label: "Vocational" },
];

interface SubjectDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  editData?: {
    _id: string;
    name: string;
    code: string;
    category: string;
    description?: string;
    credits?: number;
    totalHours?: number;
    isCompulsory: boolean;
    isActive: boolean;
    classId?: string;
  };
  classId?: string;
}

export function SubjectDrawer({
  open,
  onOpenChange,
  onSuccess,
  editData,
  classId,
}: SubjectDrawerProps) {
  const isEditMode = !!editData;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SubjectSchemaType>({
    resolver: zodResolver(SubjectSchema),
    defaultValues: {
      name: "",
      code: "",
      category: "core",
      description: "",
      credits: 0,
      isCompulsory: true,
      totalHours: 0,
      isActive: true,
      classId: classId || "",
    },
  });

  const watchCategory = watch("category");
  const watchIsCompulsory = watch("isCompulsory");
  const watchIsActive = watch("isActive");

  useEffect(() => {
    if (editData && open) {
      setValue("name", editData.name || "");
      setValue("code", editData.code || "");
      setValue(
        "category",
        (editData.category as
          | "core"
          | "elective"
          | "language"
          | "science"
          | "mathematics"
          | "social_studies"
          | "arts"
          | "physical_education"
          | "computer_science"
          | "vocational") || "core"
      );
      setValue("description", editData.description || "");
      setValue("credits", editData.credits || 0);
      setValue("totalHours", editData.totalHours || 0);
      setValue("isCompulsory", editData.isCompulsory ?? false);
      setValue("isActive", editData.isActive ?? true);

      setValue("classId", editData.classId || classId || "");
    } else if (!open) {
      reset();
    } else if (classId) {
      setValue("classId", classId);
    }
  }, [editData, open, classId, setValue, reset]);

  const onSubmit = async (data: SubjectSchemaType) => {
    try {
      if (!data.classId) {
        data.classId = editData?.classId || classId || "";
      }

      if (!data.classId) {
        toast.error("Class ID is required");
        return;
      }

      if (isEditMode) {
        if (!editData._id) {
          throw new Error("Subject ID is missing for update operation");
        }
        await subjectApi.update(editData._id, data);
        toast.success("Subject updated successfully!", {
          description: `${data.name}${data.code ? ` (${data.code})` : ""}`,
        });
      } else {
        await subjectApi.create(data);
        toast.success("Subject created successfully!", {
          description: `${data.name}${data.code ? ` (${data.code})` : ""}`,
        });
      }

      reset();
      onOpenChange(false);

      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      console.error("Error creating subject:", error);
      toast.error("Failed to create subject", {
        description:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred",
      });
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="h-[95vh] rounded-t-4xl border-0 p-0 overflow-hidden dark:bg-gray-950"
      >
        <div className="h-full overflow-y-auto">
          <SheetHeader className="sticky top-0 bg-white dark:bg-gray-950 z-10 px-6 pt-6 pb-4 border-b dark:border-gray-800">
            <div className="w-12 h-1.5 bg-gray-300 dark:bg-gray-700 rounded-full mx-auto mb-4"></div>
            <SheetTitle className="text-2xl font-bold dark:text-gray-100">
              {isEditMode ? "Edit Subject" : "Create Subject"}
            </SheetTitle>
            <SheetDescription>
              {isEditMode
                ? "Update subject information"
                : "Add a new subject to the system"}
            </SheetDescription>
          </SheetHeader>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="px-6 py-6 space-y-6"
          >
            {/* Subject Name */}
            <div className="space-y-2">
              <Label
                htmlFor="name"
                className="text-base font-semibold dark:text-gray-200"
              >
                Subject Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                {...register("name")}
                placeholder="e.g., Mathematics, English, Science"
                className="h-12 rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
              />
              {errors.name && (
                <p className="text-sm text-red-500">{errors.name.message}</p>
              )}
            </div>

            {/* Subject Code */}
            <div className="space-y-2">
              <Label
                htmlFor="code"
                className="text-base font-semibold dark:text-gray-200"
              >
                Subject Code{" "}
                <span className="text-gray-400 font-light text-xs">
                  (Leave blank to auto-generate)
                </span>
              </Label>
              <Input
                id="code"
                {...register("code")}
                placeholder="e.g., MATH101, ENG201"
                className="h-12 rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
              />
              {errors.code && (
                <p className="text-sm text-red-500">{errors.code.message}</p>
              )}
            </div>

            {/* Category */}
            <div className="space-y-2">
              <Label
                htmlFor="category"
                className="text-base font-semibold dark:text-gray-200"
              >
                Category <span className="text-red-500">*</span>
              </Label>
              <Select
                value={watchCategory}
                onValueChange={(value) =>
                  setValue(
                    "category",
                    value as
                      | "core"
                      | "elective"
                      | "language"
                      | "science"
                      | "mathematics"
                      | "social_studies"
                      | "arts"
                      | "physical_education"
                      | "computer_science"
                      | "vocational"
                  )
                }
              >
                <SelectTrigger className="h-12 rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.category && (
                <p className="text-sm text-red-500">
                  {errors.category.message}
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
                placeholder="Brief description of the subject..."
                className="min-h-[100px] rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100 resize-none"
              />
              {errors.description && (
                <p className="text-sm text-red-500">
                  {errors.description.message}
                </p>
              )}
            </div>

            {/* Credits */}
            <div className="space-y-2">
              <Label
                htmlFor="credits"
                className="text-base font-semibold dark:text-gray-200"
              >
                Credits <span className="text-gray-400">(Optional)</span>
              </Label>
              <Input
                id="credits"
                type="number"
                {...register("credits", { valueAsNumber: true })}
                placeholder="0"
                min="0"
                max="10"
                className="h-12 rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
              />
              {errors.credits && (
                <p className="text-sm text-red-500">{errors.credits.message}</p>
              )}
            </div>

            {/* Total Hours */}
            <div className="space-y-2">
              <Label
                htmlFor="totalHours"
                className="text-base font-semibold dark:text-gray-200"
              >
                Total Hours <span className="text-gray-400">(Optional)</span>
              </Label>
              <Input
                id="totalHours"
                type="number"
                {...register("totalHours", { valueAsNumber: true })}
                placeholder="0"
                min="0"
                className="h-12 rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
              />
              {errors.totalHours && (
                <p className="text-sm text-red-500">
                  {errors.totalHours.message}
                </p>
              )}
            </div>

            {/* Is Compulsory Toggle */}
            <div className="flex items-center justify-between p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900">
              <div className="space-y-0.5">
                <Label
                  htmlFor="isCompulsory"
                  className="text-base font-semibold dark:text-gray-200"
                >
                  Compulsory Subject
                </Label>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Is this a mandatory subject?
                </p>
              </div>
              <Switch
                id="isCompulsory"
                checked={watchIsCompulsory}
                onCheckedChange={(checked) => setValue("isCompulsory", checked)}
              />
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
                  Make this subject available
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
                disabled={isSubmitting}
                className="w-full h-14 rounded-xl bg-black dark:bg-white hover:bg-gray-800 dark:hover:bg-gray-100 text-white dark:text-black font-semibold text-base"
              >
                {isSubmitting ? "Creating..." : "Create Subject"}
              </Button>
            </div>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
