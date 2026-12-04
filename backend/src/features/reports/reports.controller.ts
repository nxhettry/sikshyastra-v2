import { Request, Response } from "express";
import { ZodType } from "zod";
import { handleServiceError, sendSuccess, sendValidationError } from "../../lib/http-response";
import { activityReportService } from "./activity-report.service";
import { attendanceReportService } from "./attendance-report.service";
import { performanceReportService } from "./performance-report.service";
import {
  activityReportQuerySchema,
  attendanceReportQuerySchema,
  performanceReportQuerySchema,
  scheduleReportQuerySchema,
} from "./reports.dto";
import { scheduleReportService } from "./schedule-report.service";

/** Validates the query string, runs the report and sends the standard envelope. */
const reportHandler =
  <Q>(schema: ZodType<Q>, run: (query: Q) => Promise<unknown>, failure: string) =>
  async (req: Request, res: Response) => {
    const query = schema.safeParse(req.query);
    if (!query.success) return sendValidationError(res, query.error.issues);
    try {
      return sendSuccess(res, await run(query.data), "Report generated");
    } catch (error) {
      return handleServiceError(res, error, failure);
    }
  };

export const reportsController = {
  attendance: reportHandler(
    attendanceReportQuerySchema,
    (query) => attendanceReportService.getReport(query),
    "Failed to build the attendance report"
  ),

  performanceExams: async (_req: Request, res: Response) => {
    try {
      return sendSuccess(res, await performanceReportService.listExams(), "Exams fetched");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch exams");
    }
  },

  performance: reportHandler(
    performanceReportQuerySchema,
    (query) => performanceReportService.getReport(query),
    "Failed to build the performance report"
  ),

  schedule: reportHandler(
    scheduleReportQuerySchema,
    (query) => scheduleReportService.getReport(query),
    "Failed to build the schedule report"
  ),

  activity: reportHandler(
    activityReportQuerySchema,
    (query) => activityReportService.getReport(query),
    "Failed to build the user activity report"
  ),
};
