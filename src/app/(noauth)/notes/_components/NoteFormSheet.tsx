"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { FileUpload } from "@/components/ui/file-upload";
import { useTeacherTeachingOptions } from "@/hooks/useTeacherTeachingOptions";
import { useCreateClassNote, useUpdateClassNote } from "@/hooks/useClassNotes";
import type { ClassNote, NoteAttachment } from "@/service/class-note/api";
import { NOTE_FILE_ACCEPT, NoteFormSchema, type NoteFormSchemaType } from "@/service/class-note/schema";
import { NoteAttachmentList } from "./NoteAttachmentList";
import { classLine } from "./NoteCard";

interface NoteFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When provided the sheet edits this note instead of creating one. */
  noteToEdit?: ClassNote | null;
}

const EMPTY_FORM: NoteFormSchemaType = { targetKey: "", title: "", description: "" };

export function NoteFormSheet({ open, onOpenChange, noteToEdit }: NoteFormSheetProps) {
  const isEditMode = !!noteToEdit;
  const { options, isLoading: loadingOptions } = useTeacherTeachingOptions();
  const [attachments, setAttachments] = useState<NoteAttachment[]>([]);

  const createNote = useCreateClassNote();
  const updateNote = useUpdateClassNote();
  const isSubmitting = createNote.isPending || updateNote.isPending;

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    control,
    formState: { errors },
  } = useForm<NoteFormSchemaType>({
    resolver: zodResolver(NoteFormSchema),
    defaultValues: EMPTY_FORM,
  });

  const watchTarget = useWatch({ control, name: "targetKey" });

  const sessionKey = open ? (noteToEdit?.id ?? "new") : null;
  const [syncedSessionKey, setSyncedSessionKey] = useState<string | null>(null);
  if (syncedSessionKey !== sessionKey) {
    setSyncedSessionKey(sessionKey);
    if (open) setAttachments(noteToEdit?.attachments ?? []);
  }

  useEffect(() => {
    if (!open) return;
    reset(
      noteToEdit
        ? { targetKey: "edit", title: noteToEdit.title, description: noteToEdit.description }
        : EMPTY_FORM
    );
  }, [open, noteToEdit, reset]);

  const selectedOption = useMemo(
    () => options.find((option) => option.key === watchTarget),
    [options, watchTarget]
  );

  const handleUploadComplete = useCallback(
    (url: string, name: string, size: number, type: string) => {
      setAttachments((prev) =>
        prev.some((item) => item.url === url) ? prev : [...prev, { url, name, size, type }]
      );
    },
    []
  );

  const removeAttachment = useCallback((url: string) => {
    setAttachments((prev) => prev.filter((item) => item.url !== url));
  }, []);

  const onSubmit = async (data: NoteFormSchemaType) => {
    if (attachments.length === 0) {
      toast.error("Attach at least one file");
      return;
    }

    if (isEditMode && noteToEdit) {
      await updateNote.mutateAsync({
        id: noteToEdit.id,
        data: { title: data.title, description: data.description || "", attachments },
      });
      onOpenChange(false);
      return;
    }

    if (!selectedOption) {
      toast.error("Please select a class & subject");
      return;
    }

    await createNote.mutateAsync({
      title: data.title,
      description: data.description || "",
      classId: selectedOption.classId,
      classLabel: selectedOption.classLabel,
      sectionId: selectedOption.sectionId,
      sectionLabel: selectedOption.sectionLabel,
      subjectId: selectedOption.subjectId,
      attachments,
    });
    onOpenChange(false);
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
              {isEditMode ? "Edit Notes" : "Share Notes"}
            </SheetTitle>
            <SheetDescription>
              {noteToEdit ? classLine(noteToEdit) : "Upload slides, documents or images for a class you teach"}
            </SheetDescription>
          </SheetHeader>

          <form
            onSubmit={handleSubmit((data) => onSubmit(data).catch(() => undefined))}
            className="px-6 py-6 space-y-6"
          >
            {!isEditMode && (
              <div className="space-y-2">
                <Label className="text-base font-semibold dark:text-gray-200">
                  Class &amp; Subject <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={watchTarget}
                  onValueChange={(value) => setValue("targetKey", value, { shouldValidate: true })}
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
                  <p className="text-sm text-red-500">{errors.targetKey.message}</p>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="note-title" className="text-base font-semibold dark:text-gray-200">
                Title <span className="text-red-500">*</span>
              </Label>
              <Input
                id="note-title"
                {...register("title")}
                placeholder="e.g. Chapter 4 — Photosynthesis slides"
                className="h-12 rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
              />
              {errors.title && <p className="text-sm text-red-500">{errors.title.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="note-description" className="text-base font-semibold dark:text-gray-200">
                Description <span className="text-gray-400">(Optional)</span>
              </Label>
              <Textarea
                id="note-description"
                {...register("description")}
                placeholder="What these notes cover, what to read first..."
                className="min-h-[100px] rounded-xl border-gray-200 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100 resize-none"
              />
              {errors.description && (
                <p className="text-sm text-red-500">{errors.description.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label className="text-base font-semibold dark:text-gray-200">
                Files <span className="text-red-500">*</span>
              </Label>
              <FileUpload
                onUploadComplete={handleUploadComplete}
                allowMultiple
                accept={NOTE_FILE_ACCEPT}
                helperText="PowerPoint, Word, PDF or images (max 20MB each)"
              />
              <NoteAttachmentList
                attachments={attachments}
                onRemove={removeAttachment}
                className="pt-1"
              />
            </div>

            <div className="pt-4 pb-8">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-14 rounded-xl bg-black dark:bg-white hover:bg-gray-800 dark:hover:bg-gray-100 text-white dark:text-black font-semibold text-base"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {isEditMode ? "Save Changes" : "Share Notes"}
              </Button>
            </div>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
