"use client";

import { useCallback, useMemo, useState } from "react";
import { ArrowLeft, Loader2, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MarksSheetExportDialog } from "@/components/printing/MarksSheetExportDialog";
import { useRecheckMarks } from "@/hooks/useRecheckMarks";
import { useSchoolBrand } from "@/hooks/useSchoolBrand";
import { formatClassLabel } from "@/lib/class-label";
import { MARKS_SHEET_HEADERS, MARKS_SHEET_NAME_COL, marksSheetCells } from "@/lib/printing/marks-sheet-format";
import { mapMarksSheetData, mapRecheckToMarksSheetRows } from "@/lib/printing/mappers/marks-sheet";
import { isHoliday } from "./constants";
import type { ClassSection, Subject } from "./types";

type Props = {
  exam: {
    id: string;
    title: string;
    academicYear?: string;
    schedules?: Array<{ classSectionId: string; subjectId: string | null }>;
  };
  classSections: ClassSection[];
  subjects: Subject[];
  onClose: () => void;
};

const CELL_CLASS = "border border-gray-200 px-3 py-2 dark:border-gray-700";

const subjectLabelOf = (subject?: Subject) => subject?.name || subject?.code || "Unknown subject";

export function RecheckMarksPanel({ exam, classSections, subjects, onClose }: Props) {
  const [classId, setClassId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [printOpen, setPrintOpen] = useState(false);

  const schedules = useMemo(
    () => (exam.schedules ?? []).filter((s) => s.subjectId && !isHoliday(s.subjectId)),
    [exam.schedules],
  );
  const availableSections = useMemo(
    () => classSections.filter((section) => schedules.some((s) => s.classSectionId === section.id)),
    [classSections, schedules],
  );
  const classes = useMemo(
    () => [...new Map(availableSections.map((section) => [section.parentClassId || section.id, section.className])).entries()],
    [availableSections],
  );
  const sections = useMemo(
    () => availableSections.filter((section) => (section.parentClassId || section.id) === classId),
    [availableSections, classId],
  );
  const section = sections.find((item) => item.id === sectionId);
  const subjectIds = useMemo(
    () => [...new Set(schedules.filter((s) => s.classSectionId === sectionId).map((s) => s.subjectId!))],
    [schedules, sectionId],
  );
  const subjectsById = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const ready = Boolean(section && subjectId);

  const review = useRecheckMarks(exam.id, section, subjectId);
  const { data: school } = useSchoolBrand(ready);

  const rows = useMemo(() => (review.data ? mapRecheckToMarksSheetRows(review.data) : []), [review.data]);

  const classLabel = section ? formatClassLabel(section.className, section.parentClassId ? section.sectionName : null) : "";
  const subjectLabel = subjectLabelOf(subjectsById.get(subjectId));
  const sheetData = useMemo(
    () =>
      printOpen && school && review.data
        ? mapMarksSheetData({
            rows,
            results: review.data.results,
            school,
            exam: { title: exam.title, academicYear: exam.academicYear },
            classLabel,
            subjectLabel,
          })
        : null,
    [printOpen, school, review.data, rows, exam.title, exam.academicYear, classLabel, subjectLabel],
  );

  const handleClassChange = useCallback((value: string) => {
    setClassId(value);
    setSectionId("");
    setSubjectId("");
  }, []);
  const handleSectionChange = useCallback((value: string) => {
    setSectionId(value);
    setSubjectId("");
  }, []);
  const openPrint = useCallback(() => setPrintOpen(true), []);

  return (
    <Card className="space-y-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">Recheck Marks</h3>
          <p className="text-sm text-gray-500">{exam.title} — review marks before publishing.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={openPrint}
            disabled={!ready || rows.length === 0 || !school}
            title="Print or export the marks shown below (Print, PDF, Excel)"
          >
            <Printer className="h-4 w-4" />Print / Export
          </Button>
          <Button variant="outline" onClick={onClose}><ArrowLeft className="h-4 w-4" />Back to Publish Results</Button>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1">
          <label htmlFor="recheck-class" className="text-sm font-medium">Class</label>
          <Select value={classId} onValueChange={handleClassChange}>
            <SelectTrigger id="recheck-class" className="w-full"><SelectValue placeholder="Select class" /></SelectTrigger>
            <SelectContent>{classes.map(([id, name]) => <SelectItem key={id} value={id}>{name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <label htmlFor="recheck-section" className="text-sm font-medium">Section</label>
          <Select value={sectionId} disabled={!classId} onValueChange={handleSectionChange}>
            <SelectTrigger id="recheck-section" className="w-full"><SelectValue placeholder="Select section" /></SelectTrigger>
            <SelectContent>{sections.map((item) => <SelectItem key={item.id} value={item.id}>{item.parentClassId ? item.sectionName : "All sections"}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <label htmlFor="recheck-subject" className="text-sm font-medium">Subject</label>
          <Select value={subjectId} disabled={!sectionId} onValueChange={setSubjectId}>
            <SelectTrigger id="recheck-subject" className="w-full"><SelectValue placeholder="Select subject" /></SelectTrigger>
            <SelectContent>{subjectIds.map((id) => <SelectItem key={id} value={id}>{subjectLabelOf(subjectsById.get(id))}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      {classes.length === 0 ? <p className="text-sm text-gray-500">No subjects are scheduled for this exam.</p>
        : !ready ? <p className="text-sm text-gray-500">Select a class, section, and subject to view marks.</p>
        : review.isPending ? <p role="status" className="flex items-center gap-2 text-sm"><Loader2 className="h-4 w-4 animate-spin" />Loading marks…</p>
        : review.isError ? <div role="alert" className="space-y-2"><p>Unable to load marks. Please try again.</p><Button variant="outline" onClick={() => void review.refetch()}>Retry</Button></div>
        : rows.length === 0 ? <p className="text-sm text-gray-500">No students in this section.</p>
        : <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <caption className="mb-2 text-left text-sm text-gray-500">{rows.length} students · Read-only review</caption>
            <thead><tr className="bg-gray-50 text-left dark:bg-gray-900">{MARKS_SHEET_HEADERS.map((label) => <th key={label} scope="col" className={CELL_CLASS}>{label}</th>)}</tr></thead>
            <tbody>{rows.map((row) => (
              <tr key={row.id}>
                {marksSheetCells(row).map((cell, i) => (
                  <td key={MARKS_SHEET_HEADERS[i]} className={i === MARKS_SHEET_NAME_COL ? `${CELL_CLASS} font-medium` : CELL_CLASS}>{cell}</td>
                ))}
              </tr>
            ))}</tbody>
          </table>
        </div>}
      {sheetData && <MarksSheetExportDialog open={printOpen} onOpenChange={setPrintOpen} data={sheetData} />}
    </Card>
  );
}
