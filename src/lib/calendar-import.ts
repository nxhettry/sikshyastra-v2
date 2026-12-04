import type { BulkColumn } from "@/lib/bulk-upload/columns";
import type { ParsedBulkRow, BulkTemplateConfig } from "@/lib/bulk-upload/workbook";
import { isDayKey } from "@/lib/calendar";
import { CALENDAR_EVENT_TYPES, type CalendarEventInput, type CalendarEventType } from "@/service/calendar/api";

export const CALENDAR_IMPORT_SHEET = "Calendar";

export const CALENDAR_IMPORT_COLUMNS: BulkColumn[] = [
  { key: "title", header: "Title", required: true, example: "Dashain Vacation" },
  { key: "type", header: "Type", required: true, example: "holiday", enumOptions: [...CALENDAR_EVENT_TYPES] },
  { key: "startDate", header: "Start Date (AD, YYYY-MM-DD)", required: true, example: "2026-10-15" },
  { key: "endDate", header: "End Date (AD, YYYY-MM-DD)", required: false, example: "2026-10-26" },
  { key: "classes", header: "Classes (blank = whole school)", required: false, example: "" },
  { key: "description", header: "Notes", required: false, example: "Main Dashain break" },
];

export const calendarTemplateConfig = (classLabels: string[]): BulkTemplateConfig => ({
  columns: CALENDAR_IMPORT_COLUMNS,
  sheetName: CALENDAR_IMPORT_SHEET,
  fileName: "school-calendar-template.xlsx",
  instructions: [
    "One row per holiday or event. Dates are AD in YYYY-MM-DD; leave End Date blank for a single day.",
    "Type is one of: holiday, event, exam, other. Only holidays are skipped in attendance and logbook compliance.",
    "Leave Classes blank for the whole school, or list class names exactly as below, separated by ';'.",
  ],
  referenceSections: [
    { title: "Types", values: [...CALENDAR_EVENT_TYPES] },
    { title: "Classes", values: classLabels },
  ],
});

export interface ParsedCalendarRow {
  line: number;
  title: string;
  event: CalendarEventInput | null;
  errors: string[];
}

const cell = (row: ParsedBulkRow, key: string) => String(row[key] ?? "").trim();

const EXCEL_EPOCH_OFFSET_DAYS = 25569;
const DAY_MS = 24 * 60 * 60 * 1000;

/** A date cell: typed text stays as is; Excel stores real dates as serial day numbers. */
const dateCell = (row: ParsedBulkRow, key: string) => {
  const value = row[key];
  if (typeof value === "number") {
    return new Date((value - EXCEL_EPOCH_OFFSET_DAYS) * DAY_MS).toISOString().slice(0, 10);
  }
  return cell(row, key);
};

/** Validates parsed sheet rows; `classIdByLabel` is keyed by lower-cased class label. */
export const validateCalendarRows = (
  rows: ParsedBulkRow[],
  classIdByLabel: Map<string, string>,
): ParsedCalendarRow[] =>
  rows.map((row) => {
    const errors: string[] = [];
    const title = cell(row, "title");
    const type = (cell(row, "type") || "holiday").toLowerCase() as CalendarEventType;
    const startDate = dateCell(row, "startDate");
    const endDate = dateCell(row, "endDate") || startDate;

    if (!title) errors.push("Title is missing");
    if (!CALENDAR_EVENT_TYPES.includes(type)) errors.push(`Unknown type "${cell(row, "type")}"`);
    if (!isDayKey(startDate)) errors.push("Start date must be YYYY-MM-DD (AD)");
    if (!isDayKey(endDate)) errors.push("End date must be YYYY-MM-DD (AD)");
    else if (isDayKey(startDate) && endDate < startDate) errors.push("End date is before start date");

    const classIds: string[] = [];
    for (const label of cell(row, "classes").split(/[;|]/).map((part) => part.trim()).filter(Boolean)) {
      const id = classIdByLabel.get(label.toLowerCase());
      if (id) classIds.push(id);
      else errors.push(`Unknown class "${label}"`);
    }

    return {
      line: row.rowNumber,
      title: title || "(untitled)",
      errors,
      event: errors.length
        ? null
        : { title, type, startDate, endDate, classIds, description: cell(row, "description") || undefined },
    };
  });
