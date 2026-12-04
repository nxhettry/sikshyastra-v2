import { Request, Response } from "express";
import {
  createScholarshipSchemeSchema,
  updateScholarshipSchemeSchema,
  awardScholarshipSchema,
  previewScholarshipSchema,
  updateAwardDatesSchema,
  revokeScholarshipSchema,
  previewAdmissionScholarshipsSchema,
} from "./scholarship.dto";
import { scholarshipService } from "./scholarship.service";
import { param, parseBody, respond } from "./http-response";

// Routes are mounted behind `authenticate`, which verifies the token.
const getActorId = (req: Request): string => req.auth!.userId;

class ScholarshipController {
  // ── Schemes ────────────────────────────────────────────────────────────────

  listSchemes(req: Request, res: Response) {
    return respond(res, async () => ({
      schemes: await scholarshipService.listSchemes(req.query.activeOnly === "true"),
    }));
  }

  createScheme(req: Request, res: Response) {
    const data = parseBody(req, res, createScholarshipSchemeSchema);
    if (!data) return;
    return respond(res, async () => ({ scheme: await scholarshipService.createScheme(data, getActorId(req)) }), 201);
  }

  updateScheme(req: Request, res: Response) {
    const data = parseBody(req, res, updateScholarshipSchemeSchema);
    if (!data) return;
    return respond(res, async () => ({
      scheme: await scholarshipService.updateScheme(param(req, "schemeId"), data, getActorId(req)),
    }));
  }

  deleteScheme(req: Request, res: Response) {
    return respond(res, () => scholarshipService.deleteScheme(param(req, "schemeId")));
  }

  // ── Student scholarships ───────────────────────────────────────────────────

  listStudentScholarships(req: Request, res: Response) {
    return respond(res, async () => ({
      scholarships: await scholarshipService.listStudentScholarships(param(req, "studentId")),
    }));
  }

  awardScholarship(req: Request, res: Response) {
    const data = parseBody(req, res, awardScholarshipSchema);
    if (!data) return;
    return respond(
      res,
      async () => ({
        scholarship: await scholarshipService.awardScholarship(param(req, "studentId"), data, getActorId(req)),
      }),
      201,
    );
  }

  previewAward(req: Request, res: Response) {
    const data = parseBody(req, res, previewScholarshipSchema);
    if (!data) return;
    return respond(res, async () => ({
      preview: await scholarshipService.previewAward(param(req, "studentId"), data),
    }));
  }

  previewAdmissionDiscounts(req: Request, res: Response) {
    const data = parseBody(req, res, previewAdmissionScholarshipsSchema);
    if (!data) return;
    return respond(res, async () => ({
      lines: await scholarshipService.previewAdmissionDiscounts(param(req, "studentId"), data),
    }));
  }

  updateAwardDates(req: Request, res: Response) {
    const data = parseBody(req, res, updateAwardDatesSchema);
    if (!data) return;
    return respond(res, async () => ({
      scholarship: await scholarshipService.updateAwardDates(
        param(req, "studentId"),
        param(req, "scholarshipId"),
        data,
        getActorId(req),
      ),
    }));
  }

  revokeScholarship(req: Request, res: Response) {
    const data = parseBody(req, res, revokeScholarshipSchema);
    if (!data) return;
    return respond(res, async () => ({
      scholarship: await scholarshipService.revokeScholarship(
        param(req, "studentId"),
        param(req, "scholarshipId"),
        data,
        getActorId(req),
      ),
    }));
  }
}

export const scholarshipController = new ScholarshipController();
