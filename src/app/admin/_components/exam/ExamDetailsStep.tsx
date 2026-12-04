"use client";

import { memo, useCallback, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DualDateInput } from "@/components/DualDateInput";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { SearchSelect, type SearchSelectOption } from "@/components/SearchSelect";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ClassMultiSelect } from "./ClassMultiSelect";
import { EXAM_TYPES, EXAM_TYPE_LABELS, type AcademicYearOption, type ClassSection, type ExamType } from "./types";
import { formatLongDate } from "./utils";

type Props = {
  title: string;
  onTitleChange: (value: string) => void;
  academicYearId: string;
  onAcademicYearChange: (id: string, option: AcademicYearOption | null) => void;
  academicYears: AcademicYearOption[];
  examType: ExamType;
  onExamTypeChange: (value: ExamType) => void;
  startDate: string;
  onStartDateChange: (value: string) => void;
  endDate: string;
  onEndDateChange: (value: string) => void;
  description: string;
  onDescriptionChange: (value: string) => void;
  classSections: ClassSection[];
  selectedClassSectionIds: string[];
  onClassSectionIdsChange: (next: string[]) => void;
  lastSavedAt: string | null;
};

function ExamDetailsStepInner({
  title,
  onTitleChange,
  academicYearId,
  onAcademicYearChange,
  academicYears,
  examType,
  onExamTypeChange,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  description,
  onDescriptionChange,
  classSections,
  selectedClassSectionIds,
  onClassSectionIdsChange,
  lastSavedAt,
}: Props) {
  const yearOptions = useMemo<SearchSelectOption[]>(
    () =>
      academicYears.map((year) => ({
        value: year.id,
        label: year.title,
      })),
    [academicYears],
  );

  const handleYearChange = useCallback(
    (next: string) => {
      const option = academicYears.find((year) => year.id === next) ?? null;
      onAcademicYearChange(next, option);
    },
    [academicYears, onAcademicYearChange],
  );

  const selectedYearTitle =
    academicYears.find((year) => year.id === academicYearId)?.title ?? "Not selected";

  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="exam-title">Exam Title</Label>
            <Input
              id="exam-title"
              value={title}
              onChange={(event) => onTitleChange(event.target.value)}
              placeholder="Mid-Term Examination"
            />
          </div>
          <div className="space-y-2">
            <Label>Academic Year</Label>
            <SearchSelect
              value={academicYearId}
              onChange={handleYearChange}
              options={yearOptions}
              placeholder="Search academic year…"
              emptyLabel="No academic years configured."
              ariaLabel="Academic year"
            />
          </div>
          <div className="space-y-2">
            <Label>Exam Type</Label>
            <Select value={examType} onValueChange={(value) => onExamTypeChange(value as ExamType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EXAM_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {EXAM_TYPE_LABELS[type]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-gray-500">Drives the admit-card symbol number (admission year + class code, e.g. 2081-GM2-0012).</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="exam-start">Start Date</Label>
            <DualDateInput
              id="exam-start"
              value={startDate}
              onChange={onStartDateChange}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="exam-end">End Date</Label>
            <DualDateInput
              id="exam-end"
              value={endDate}
              min={startDate}
              onChange={onEndDateChange}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="exam-description">Description (optional)</Label>
          <Textarea
            id="exam-description"
            value={description}
            onChange={(event) => onDescriptionChange(event.target.value)}
            placeholder="Add optional notes or grading policy."
          />
        </div>
        <ClassMultiSelect
          label="Participating classes & sections"
          options={classSections}
          selectedIds={selectedClassSectionIds}
          onChange={onClassSectionIdsChange}
        />
      </div>

      <Card className="space-y-3 border-dashed p-4">
        <h4 className="text-sm font-semibold text-gray-900 dark:text-white">Exam Summary</h4>
        <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
          <p>Title: {title || "Untitled Exam"}</p>
          <p>Type: {EXAM_TYPE_LABELS[examType]}</p>
          <p>Academic Year: {selectedYearTitle}</p>
          <p>
            Dates: {startDate || "Start"} → {endDate || "End"}
          </p>
          <p>Classes: {selectedClassSectionIds.length || 0}</p>
        </div>
        <div className="space-y-2">
          <Badge variant="secondary">Draft state auto-saves</Badge>
          <p className="text-xs text-gray-500">
            Last saved {lastSavedAt ? formatLongDate(lastSavedAt) : "not yet"}
          </p>
        </div>
      </Card>
    </div>
  );
}

export const ExamDetailsStep = memo(ExamDetailsStepInner);
