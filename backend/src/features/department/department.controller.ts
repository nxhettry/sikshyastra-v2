import { Request, Response } from "express";
import { ZodIssue } from "zod";
import {
  createDepartmentSchema,
  listDepartmentsQuerySchema,
  updateDepartmentSchema,
} from "./department.dto";
import { ServiceError, departmentService } from "./department.service";

const sendSuccess = <T>(res: Response, data: T | null, message = "Success", statusCode = 200) => {
  return res.status(statusCode).json({ success: true, message, data });
};

const sendError = (res: Response, message: string, statusCode = 500, errors?: unknown) => {
  return res.status(statusCode).json({ success: false, message, error: errors, data: null });
};

const mapZodErrors = (issues: ZodIssue[]) =>
  issues.map((err) => ({ field: err.path.join("."), message: err.message }));

const handleServiceError = (res: Response, error: unknown, fallbackMessage: string) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(res, serviceError.message, serviceError.statusCode, serviceError.details);
  }
  return sendError(res, fallbackMessage, 500, error);
};

class DepartmentController {
  async createDepartment(req: Request, res: Response) {
    const validation = createDepartmentSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const department = await departmentService.createDepartment(validation.data);
      return sendSuccess(res, department, "Department created successfully", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to create department");
    }
  }

  async getDepartments(req: Request, res: Response) {
    const validation = listDepartmentsQuerySchema.safeParse(req.query);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const departments = await departmentService.getDepartments(validation.data);
      return sendSuccess(res, departments, "Departments fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch departments");
    }
  }

  async getDepartmentById(req: Request, res: Response) {
    try {
      const department = await departmentService.getDepartmentById(req.params.id as string);
      return sendSuccess(res, department, "Department fetched successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch department");
    }
  }

  async updateDepartment(req: Request, res: Response) {
    const validation = updateDepartmentSchema.safeParse(req.body);
    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const department = await departmentService.updateDepartment(
        req.params.id as string,
        validation.data,
      );
      return sendSuccess(res, department, "Department updated successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update department");
    }
  }

  async deleteDepartment(req: Request, res: Response) {
    try {
      const result = await departmentService.deleteDepartment(req.params.id as string);
      return sendSuccess(res, result, "Department deleted successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to delete department");
    }
  }
}

export const departmentController = new DepartmentController();
