import { Request, Response } from "express";
import { ZodIssue } from "zod";
import {
  createClassTestSchema,
  listClassTestFiltersSchema,
  updateClassTestSchema,
  upsertResultsSchema,
} from "./class-test.dto";
import { classTestService, ServiceError } from "./class-test.service";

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
    return sendError(res, serviceError.message, serviceError.statusCode, serviceError.details);
  }
  return sendError(res, fallbackMessage, 500, error);
};

// "Manage any" scope. class_tests:manage itself is held by both admin-tier
// roles AND plain teachers (see rbac.config.ts) — teachers need it to manage
// their OWN tests — so it can't be used to tell the two apart. exams:manage
// is the right discriminator: every admin-tier role that can touch class
// tests broadly (principal/admin via allPermissions, viceprincipal,
// coordinator) also holds exams:manage for the sibling Exam module; a plain
// teacher only ever gets exams:view. No req.auth.permissions.includes("*")
// wildcard exists in this system — requirePermission does a literal Set
// membership check (see authenticate.ts), so "*" would never match anyway.
const isAdminActor = (req: Request) => Boolean(req.auth?.permissions?.includes("exams:manage"));

class ClassTestController {
  async create(req: Request, res: Response) {
    const validation = createClassTestSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }
    try {
      const test = await classTestService.create(validation.data, req.auth!.userId);
      return sendSuccess(res, test, "Class test created successfully", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to create class test");
    }
  }

  async getById(req: Request, res: Response) {
    try {
      const test = await classTestService.getById(req.params.classTestId as string);
      return sendSuccess(res, test, "Class test fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch class test");
    }
  }

  async update(req: Request, res: Response) {
    const validation = updateClassTestSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }
    try {
      const test = await classTestService.update(
        req.params.classTestId as string,
        validation.data,
        req.auth!.userId,
        isAdminActor(req)
      );
      return sendSuccess(res, test, "Class test updated successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update class test");
    }
  }

  async delete(req: Request, res: Response) {
    try {
      const result = await classTestService.delete(
        req.params.classTestId as string,
        req.auth!.userId,
        isAdminActor(req)
      );
      return sendSuccess(res, result, result.message);
    } catch (error) {
      return handleServiceError(res, error, "Failed to delete class test");
    }
  }

  async publish(req: Request, res: Response) {
    try {
      const test = await classTestService.publish(
        req.params.classTestId as string,
        req.auth!.userId,
        isAdminActor(req)
      );
      return sendSuccess(res, test, "Class test published successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to publish class test");
    }
  }

  async list(req: Request, res: Response) {
    const validation = listClassTestFiltersSchema.safeParse(req.query);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }
    try {
      const result = await classTestService.list(validation.data);
      return sendSuccess(res, result, "Class tests fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch class tests");
    }
  }

  async getRoster(req: Request, res: Response) {
    try {
      const roster = await classTestService.getRoster(req.params.classTestId as string);
      return sendSuccess(res, roster, "Roster fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch roster");
    }
  }

  async upsertResults(req: Request, res: Response) {
    const validation = upsertResultsSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }
    try {
      const test = await classTestService.upsertResults(
        req.params.classTestId as string,
        validation.data,
        req.auth!.userId,
        isAdminActor(req)
      );
      return sendSuccess(res, test, "Results saved successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to save results");
    }
  }

  async getMyResults(req: Request, res: Response) {
    try {
      const results = await classTestService.getMyResults(req.auth!.userId);
      return sendSuccess(res, results, "Results fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch results");
    }
  }
}

export const classTestController = new ClassTestController();
