import { Request, Response } from "express";
import { courseSessionService, courseAdmissionIds } from "./course-session.service";
import { saveCourseSessionSchema } from "./course-session.dto";
import { feeHeadService } from "./fee-head.service";
import { createFeeHeadSchema, updateFeeHeadSchema } from "./fee-head.dto";
import { feeSettingsService } from "./fee-settings.service";
import { feeSettingsSchema } from "./fee-settings.dto";
import { installmentService } from "./installment.service";
import { param, parseBody, queryString, respond } from "./http-response";

/** Course sessions, the fee head catalog and school fee settings. */
class FeeStructureController {
  listSessions(req: Request, res: Response) {
    return respond(res, () => courseSessionService.listSessions(queryString(req, "academicYearId")));
  }

  saveSession(req: Request, res: Response) {
    const data = parseBody(req, res, saveCourseSessionSchema);
    if (!data) return;
    const courseId = param(req, "courseId");
    return respond(res, async () => {
      const year = await courseSessionService.saveSession(courseId, data, req.auth!.userId);
      if (year) await installmentService.rebuildQuietly(await courseAdmissionIds(courseId, year));
      return { courseId, changed: Boolean(year) };
    });
  }

  listStudentCycles(req: Request, res: Response) {
    return respond(res, () => courseSessionService.listStudentCycles(param(req, "studentId")));
  }

  listFeeHeads(req: Request, res: Response) {
    return respond(res, () => feeHeadService.list(queryString(req, "active") === "true"));
  }

  createFeeHead(req: Request, res: Response) {
    const data = parseBody(req, res, createFeeHeadSchema);
    if (!data) return;
    return respond(res, () => feeHeadService.create(data, req.auth!.userId), 201);
  }

  updateFeeHead(req: Request, res: Response) {
    const data = parseBody(req, res, updateFeeHeadSchema);
    if (!data) return;
    return respond(res, () => feeHeadService.update(param(req, "headId"), data, req.auth!.userId));
  }

  getFeeSettings(_req: Request, res: Response) {
    return respond(res, () => feeSettingsService.get());
  }

  updateFeeSettings(req: Request, res: Response) {
    const data = parseBody(req, res, feeSettingsSchema);
    if (!data) return;
    return respond(res, () => feeSettingsService.update(data, req.auth!.userId));
  }
}

export const feeStructureController = new FeeStructureController();
