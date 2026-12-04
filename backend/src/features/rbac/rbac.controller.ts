import { Request, Response } from "express";
import { ZodIssue } from "zod";
import { permissionCatalog } from "./rbac.config";
import { updateRolePermissionSchema } from "./rbac.dto";
import { ServiceError, rbacService } from "./rbac.service";

const sendSuccess = <T>(
  res: Response,
  data: T | null,
  message = "Success",
  statusCode = 200
) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

const sendError = (
  res: Response,
  message: string,
  statusCode = 500,
  errors?: unknown
) => {
  return res.status(statusCode).json({
    success: false,
    message,
    error: errors,
    data: null,
  });
};

const mapZodErrors = (issues: ZodIssue[]) => {
  return issues.map((err) => ({
    field: err.path.join("."),
    message: err.message,
  }));
};

const ensurePrincipal = (req: Request) => {
  const auth = req.auth;
  if (!auth) {
    return { success: false as const, statusCode: 401, message: "Authentication required" };
  }

  if (auth.role !== "principal") {
    return {
      success: false as const,
      statusCode: 403,
      message: "Only principal can manage role permissions",
    };
  }

  return { success: true as const, auth };
};

const handleServiceError = (res: Response, error: unknown, fallbackMessage: string) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(res, serviceError.message, serviceError.statusCode, serviceError.details);
  }

  return sendError(res, fallbackMessage, 500, error);
};

class RbacController {
  async getRolePermissionMatrix(req: Request, res: Response) {
    const auth = ensurePrincipal(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    try {
      const matrix = await rbacService.getRolePermissionMatrix(auth.auth.schoolId);

      return sendSuccess(
        res,
        {
          matrix,
          permissionCatalog,
        },
        "Role permission matrix fetched successfully"
      );
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch role permission matrix");
    }
  }

  async updateRolePermissions(req: Request, res: Response) {
    const auth = ensurePrincipal(req);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const validation = updateRolePermissionSchema.safeParse(req.body);

    if (!validation.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(validation.error.issues));
    }

    try {
      const updated = await rbacService.updateRolePermissions(auth.auth.schoolId, {
        ...validation.data,
        updatedBy: auth.auth.userId,
      });

      return sendSuccess(res, updated, "Role permissions updated successfully");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update role permissions");
    }
  }
}

export const rbacController = new RbacController();
