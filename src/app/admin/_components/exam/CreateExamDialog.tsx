"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { examApi } from "@/service/exam/api";
import { ExamDetailsStep } from "./ExamDetailsStep";
import type { AcademicYearOption, ClassSection, ExamType } from "./types";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  academicYears: AcademicYearOption[];
  classSections: ClassSection[];
};

export function CreateExamDialog({
  open,
  onOpenChange,
  academicYears,
  classSections,
}: Props) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [academicYearId, setAcademicYearId] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [examType, setExamType] = useState<ExamType>("TERMINAL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [description, setDescription] = useState("");
  const [classSectionIds, setClassSectionIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Reset on close so reopening starts clean.
  useEffect(() => {
    if (open) return;
    setTitle("");
    setAcademicYearId("");
    setAcademicYear("");
    setExamType("TERMINAL");
    setStartDate("");
    setEndDate("");
    setDescription("");
    setClassSectionIds([]);
    setSubmitting(false);
  }, [open]);

  const handleAcademicYearChange = (
    id: string,
    option: AcademicYearOption | null,
  ) => {
    setAcademicYearId(id);
    if (option) setAcademicYear(option.title);
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      toast.error("Please enter an exam title.");
      return;
    }
    if (!academicYearId || !academicYear) {
      toast.error("Please pick an academic year.");
      return;
    }
    if (!startDate || !endDate) {
      toast.error("Please set start and end dates.");
      return;
    }
    if (new Date(endDate) < new Date(startDate)) {
      toast.error("End date must be on or after the start date.");
      return;
    }
    if (classSectionIds.length === 0) {
      toast.error("Pick at least one class.");
      return;
    }
    setSubmitting(true);
    try {
      const created = (await examApi.create({
        title,
        academicYear,
        examType,
        startDate,
        endDate,
        description: description || undefined,
        classSectionIds,
        dates: [],
        schedules: [],
      })) as { id?: string };
      if (!created?.id) throw new Error("Server returned no exam id.");
      toast.success("Exam created — pick subjects for each day.");
      onOpenChange(false);
      router.push(`/admin/exams/${created.id}?step=schedule`);
    } catch (err) {
      console.error("Create exam failed", err);
      toast.error(
        err instanceof Error && err.message
          ? err.message
          : "Failed to create exam.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Exam</DialogTitle>
          <DialogDescription>
            Set the basics. You&apos;ll pick subjects for each day on the next
            screen.
          </DialogDescription>
        </DialogHeader>
        <ExamDetailsStep
          title={title}
          onTitleChange={setTitle}
          academicYearId={academicYearId}
          onAcademicYearChange={handleAcademicYearChange}
          academicYears={academicYears}
          examType={examType}
          onExamTypeChange={setExamType}
          startDate={startDate}
          onStartDateChange={setStartDate}
          endDate={endDate}
          onEndDateChange={setEndDate}
          description={description}
          onDescriptionChange={setDescription}
          classSections={classSections}
          selectedClassSectionIds={classSectionIds}
          onClassSectionIdsChange={setClassSectionIds}
          lastSavedAt={null}
        />
        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Create &amp; Continue
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
