import { Request, Response } from "express";
import { ZodIssue } from "zod";
import {
  createSchoolSchema,
  hardDeleteSchoolSchema,
  updateSchoolFeaturesSchema,
  updateSchoolSchema,
} from "./platform.dto";
import { ServiceError, platformSchoolsService } from "./platform-schools.service";

const sendSuccess = <T>(res: Response, data: T | null, message = "Success", statusCode = 200) => {
  return res.status(statusCode).json({ success: true, message, data });
};

const sendError = (res: Response, message: string, statusCode = 500, errors?: unknown) => {
  return res.status(statusCode).json({ success: false, message, error: errors, data: null });
};

const mapZodErrors = (issues: ZodIssue[]) => {
  return issues.map((err) => ({ field: err.path.join("."), message: err.message }));
};

const handleServiceError = (res: Response, error: unknown, fallbackMessage: string) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(res, serviceError.message, serviceError.statusCode);
  }
  return sendError(res, fallbackMessage, 500, error);
};

class PlatformSchoolsController {
  async listSchools(req: Request, res: Response) {
    try {
      const includeArchived = req.query.includeArchived === "true";
      const schools = await platformSchoolsService.listSchools(includeArchived);
      return sendSuccess(res, schools, "Schools fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch schools");
    }
  }

  async getSchool(req: Request, res: Response) {
    try {
      const school = await platformSchoolsService.getSchool(req.params.id as string);
      return sendSuccess(res, school, "School fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch school");
    }
  }

  async createSchool(req: Request, res: Response) {
    const validation = createSchoolSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const school = await platformSchoolsService.createSchool(validation.data);
      return sendSuccess(res, school, "School created successfully", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to create school");
    }
  }

  async updateSchool(req: Request, res: Response) {
    const validation = updateSchoolSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const school = await platformSchoolsService.updateSchool(
        req.params.id as string,
        validation.data
      );
      return sendSuccess(res, school, "School updated successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update school");
    }
  }

  async archiveSchool(req: Request, res: Response) {
    try {
      const result = await platformSchoolsService.archiveSchool(req.params.id as string);
      return sendSuccess(res, result, "School archived");
    } catch (error) {
      return handleServiceError(res, error, "Failed to archive school");
    }
  }

  async restoreSchool(req: Request, res: Response) {
    try {
      const result = await platformSchoolsService.restoreSchool(req.params.id as string);
      return sendSuccess(res, result, "School restored");
    } catch (error) {
      return handleServiceError(res, error, "Failed to restore school");
    }
  }

  async hardDeleteSchool(req: Request, res: Response) {
    const validation = hardDeleteSchoolSchema.safeParse({ confirmSlug: req.query.confirmSlug });
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const result = await platformSchoolsService.hardDeleteSchool(
        req.params.id as string,
        validation.data,
      );
      return sendSuccess(res, result, "School permanently deleted");
    } catch (error) {
      return handleServiceError(res, error, "Failed to delete school");
    }
  }

  async listStaff(req: Request, res: Response) {
    try {
      const result = await platformSchoolsService.listStaff(req.params.id as string);
      return sendSuccess(res, result, "Staff fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch staff");
    }
  }

  async resetStaffPassword(req: Request, res: Response) {
    try {
      const result = await platformSchoolsService.resetStaffPassword(
        req.params.id as string,
        req.params.userId as string,
      );
      return sendSuccess(res, result, "Password reset — copy it now, it will not be shown again");
    } catch (error) {
      return handleServiceError(res, error, "Failed to reset password");
    }
  }

  async rotateAttendanceDeviceSecret(req: Request, res: Response) {
    try {
      const result = await platformSchoolsService.rotateAttendanceDeviceSecret(
        req.params.id as string
      );
      return sendSuccess(
        res,
        result,
        "Device secret issued — copy it now, it will not be shown again"
      );
    } catch (error) {
      return handleServiceError(res, error, "Failed to issue device secret");
    }
  }

  async getFeatures(req: Request, res: Response) {
    try {
      const features = await platformSchoolsService.getFeatures(req.params.id as string);
      return sendSuccess(res, features, "Features fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch features");
    }
  }

  async updateFeatures(req: Request, res: Response) {
    const validation = updateSchoolFeaturesSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const features = await platformSchoolsService.updateFeatures(
        req.params.id as string,
        validation.data,
        req.platformAuth?.platformAdminId
      );
      return sendSuccess(res, features, "Features updated successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update features");
    }
  }
}

export const platformSchoolsController = new PlatformSchoolsController();
