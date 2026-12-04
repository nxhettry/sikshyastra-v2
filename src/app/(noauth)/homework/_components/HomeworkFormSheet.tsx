"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Paperclip, X } from "lucide-react";
import { toast } from "sonner";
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
import { DualDateInput } from "@/components/DualDateInput";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { FileUpload } from "@/components/ui/file-upload";
import {
  HomeworkFormSchema,
  HomeworkFormSchemaType,
} from "@/service/homework/schema";
import { useTeacherTeachingOptions } from "@/hooks/useTeacherTeachingOptions";
import { useCreateHomework, useUpdateHomework } from "@/hooks/useHomework";
import type { HomeworkResponse } from "@/hooks/useHomework";

interface HomeworkFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When provided the sheet edits this homework instead of creating one. */
  homeworkToEdit?: HomeworkResponse | null;
}

const todayISO = () => new Date().toISOString().split("T")[0];

const toDateInput = (value?: string | null) =>
  value ? new Date(value).toISOString().split("T")[0] : "";

/** Derives a readable label from a stored attachment URL. */
const attachmentLabel = (url: string) => {
  try {
    const last = new URL(url).pathname.split("/").pop() || url;
    return decodeURIComponent(last);
  } catch {
    return url;
  }
};

export function HomeworkFormSheet({
  open,
  onOpenChange,
  homeworkToEdit,
}: HomeworkFormSheetProps) {
  const isEditMode = !!homeworkToEdit;
  const { options, isLoading: loadingOptions } = useTeacherTeachingOptions();
  const [attachments, setAttachments] = useState<string[]>([]);

  const createHomework = useCreateHomework();
  const updateHomework = useUpdateHomework();
  const isSubmitting = createHomework.isPending || updateHomework.isPending;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<HomeworkFormSchemaType>({
    resolver: zodResolver(HomeworkFormSchema),
    defaultValues: {
      targetKey: "",
      title: "",
      description: "",
      assignedDate: todayISO(),
      dueDate: "",
    },
  });

  const watchTarget = watch("targetKey");

  // Hydrate the form whenever the sheet opens (edit) or resets (create).
  useEffect(() => {
    if (!open) return;
    if (homeworkToEdit) {
      reset({
        targetKey: "edit",
        title: homeworkToEdit.title,
        description: homeworkToEdit.description || "",
        assignedDate: toDateInput(homeworkToEdit.assignedDate) || todayISO(),
        dueDate: toDateInput(homeworkToEdit.dueDate),
      });
      setAttachments(homeworkToEdit.attachments ?? []);
    } else {
      reset({
        targetKey: "",
        title: "",
        description: "",
        assignedDate: todayISO(),
        dueDate: "",
      });
      setAttachments([]);
    }
  }, [open, homeworkToEdit, reset]);

  const selectedOption = useMemo(
    () => options.find((option) => option.key === watchTarget),
    [options, watchTarget]
  );

  const handleUploadComplete = (url: string) => {
    setAttachments((prev) => (prev.includes(url) ? prev : [...prev, url]));
  };

  const removeAttachment = (value: string) => {
    setAttachments((prev) => prev.filter((item) => item !== value));
  };

  const onSubmit = async (data: HomeworkFormSchemaType) => {
    if (isEditMode && homeworkToEdit) {
      try {
        await updateHomework.mutateAsync({
          id: homeworkToEdit._id,
          data: {
            title: data.title,
            description: data.description || "",
            assignedDate: data.assignedDate,
            dueDate: data.dueDate || undefined,
            attachments,
          },
        });
        toast.success("Homework updated");
        onOpenChange(false);
      } catch {
        toast.error("Failed to update homework");
      }
      return;
    }

    if (!selectedOption) {
      toast.error("Please select a class & subject");
      return;
    }

    await createHomework.mutateAsync(
      {
        title: data.title,
        description: data.description || "",
        classId: selectedOption.classId,
        classLabel: selectedOption.classLabel,
        sectionId: selectedOption.sectionId,
        sectionLabel: selectedOption.sectionLabel,
        subjectId: selectedOption.subjectId,
        assignedDate: data.assignedDate,
        dueDate: data.dueDate || undefined,
        attachments,
      },
      {
        onSuccess: () => onOpenChange(false),
      }
    );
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
              {isEditMode ? "Edit Homework" : "Assign Homework"}
            </SheetTitle>
            <SheetDescription>
              {isEditMode
                ? homeworkToEdit
                  ? `${homeworkToEdit.classLabel} • ${
                      typeof homeworkToEdit.subjectId === "object"
                        ? homeworkToEdit.subjectId?.name
                        : "Subject"
                    }`
                  : ""
                : "Assign work to a class you teach"}
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="px-6 py-6 space-y-6">
            {/* Target class & subject — only when creating */}
            {!isEditMode && (
              <div className="space-y-2">
                <Label className="text-base font-semibold dark:text-gray-200">
                  Class &amp; Subject <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={watchTarget}
                  onValueChange={(value) => setValue("targetKey", value)}
                  disabled={loadingOptions || options.length === 0}
                >
                  <SelectTrigger className="h-12 rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100">
                    <SelectValue
                      placeholder={
                        loadingOptions
                          ? "Loading your classes..."
                          : options.length === 0
                          ? "No scheduled classes found"
                          : "Select a class & subject"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {options.map((option) => (
                      <SelectItem key={option.key} value={option.key}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.targetKey && (
                  <p className="text-sm text-red-500">
                    {errors.targetKey.message}
                  </p>
                )}
              </div>
            )}

            {/* Title */}
            <div className="space-y-2">
              <Label
                htmlFor="title"
                className="text-base font-semibold dark:text-gray-200"
              >
                Title <span className="text-red-500">*</span>
              </Label>
              <Input
                id="title"
                {...register("title")}
                placeholder="e.g. Chapter 3 exercises"
                className="h-12 rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
              />
              {errors.title && (
                <p className="text-sm text-red-500">{errors.title.message}</p>
              )}
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label
                htmlFor="description"
                className="text-base font-semibold dark:text-gray-200"
              >
                Instructions <span className="text-gray-400">(Optional)</span>
              </Label>
              <Textarea
                id="description"
                {...register("description")}
                placeholder="Describe the homework, questions to solve, references..."
                className="min-h-[100px] rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100 resize-none"
              />
              {errors.description && (
                <p className="text-sm text-red-500">
                  {errors.description.message}
                </p>
              )}
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label
                  htmlFor="assignedDate"
                  className="text-base font-semibold dark:text-gray-200"
                >
                  Assigned <span className="text-red-500">*</span>
                </Label>
                <DualDateInput
                  id="assignedDate"
                  value={watch("assignedDate")}
                  onChange={(value) => setValue("assignedDate", value)}
                />
                {errors.assignedDate && (
                  <p className="text-sm text-red-500">
                    {errors.assignedDate.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label
                  htmlFor="dueDate"
                  className="text-base font-semibold dark:text-gray-200"
                >
                  Due <span className="text-gray-400">(Optional)</span>
                </Label>
                <DualDateInput
                  id="dueDate"
                  value={watch("dueDate")}
                  min={watch("assignedDate")}
                  onChange={(value) => setValue("dueDate", value)}
                />
                {errors.dueDate && (
                  <p className="text-sm text-red-500">
                    {errors.dueDate.message}
                  </p>
                )}
              </div>
            </div>

            {/* Attachments */}
            <div className="space-y-2">
              <Label className="text-base font-semibold dark:text-gray-200">
                Attachments <span className="text-gray-400">(Optional)</span>
              </Label>
              <FileUpload
                onUploadComplete={handleUploadComplete}
                allowMultiple
                helperText="Upload worksheets, images or PDFs (max 20MB each)"
              />
              {attachments.length > 0 && (
                <div className="space-y-2 pt-1">
                  {attachments.map((attachment) => (
                    <div
                      key={attachment}
                      className="flex items-center gap-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 px-3 py-2"
                    >
                      <Paperclip className="h-4 w-4 text-gray-400 shrink-0" />
                      <a
                        href={attachment}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 truncate text-sm text-blue-600 dark:text-blue-300 hover:underline"
                      >
                        {attachmentLabel(attachment)}
                      </a>
                      <button
                        type="button"
                        onClick={() => removeAttachment(attachment)}
                        className="text-gray-400 hover:text-red-500"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 pb-8">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-14 rounded-xl bg-black dark:bg-white hover:bg-gray-800 dark:hover:bg-gray-100 text-white dark:text-black font-semibold text-base"
              >
                {isSubmitting && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                {isEditMode ? "Save Changes" : "Assign Homework"}
              </Button>
            </div>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
