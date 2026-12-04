import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodIssue } from "zod";
import {
  listVendorsQuerySchema,
  vendorSchema,
  vendorUpdateSchema,
} from "./vendor.dto";
import { tokenPayloadSchema } from "./general-ledger.dto";
import { ServiceError } from "./service-error";
import { vendorService } from "./vendor.service";

const sendSuccess = <T>(
  res: Response,
  data: T | null,
  message = "Success",
  statusCode = 200,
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
  error?: unknown,
) => {
  return res.status(statusCode).json({
    success: false,
    message,
    error,
    data: null,
  });
};

const mapZodErrors = (issues: ZodIssue[]) =>
  issues.map((issue) => ({
    field: issue.path.join("."),
    message: issue.message,
  }));

const readAccessToken = (req: Request): string | null => {
  const rawCookie = req.headers.cookie;
  if (!rawCookie) return null;
  for (const cookie of rawCookie.split(";")) {
    const trimmed = cookie.trim();
    if (!trimmed.startsWith("accessToken=")) continue;
    const token = trimmed.slice("accessToken=".length);
    return token ? decodeURIComponent(token) : null;
  }
  return null;
};

const VIEW_PERMISSIONS = ["finance:manage", "fees:manage", "ledger:manage"];
const WRITE_PERMISSIONS = ["finance:manage"];

const getAuthenticatedUser = (req: Request) => {
  const token = readAccessToken(req);
  if (!token) {
    return {
      success: false as const,
      statusCode: 401,
      message: "Authentication required",
    };
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return {
      success: false as const,
      statusCode: 500,
      message: "JWT_SECRET is not defined",
    };
  }

  let decoded: unknown;
  try {
    decoded = jwt.verify(token, jwtSecret);
  } catch {
    return {
      success: false as const,
      statusCode: 401,
      message: "Invalid or expired token",
    };
  }

  const parsed = tokenPayloadSchema.safeParse(decoded);
  if (!parsed.success) {
    return {
      success: false as const,
      statusCode: 401,
      message: "Invalid or expired token",
    };
  }

  return { success: true as const, payload: parsed.data };
};

const enforcePermissions = (req: Request, required: string[]) => {
  const auth = getAuthenticatedUser(req);
  if (!auth.success) return auth;

  const { role, permissions = [] } = auth.payload;
  if (role === "principal" || role === "admin") {
    return { success: true as const, payload: auth.payload };
  }
  const allowed = required.some((p) => permissions.includes(p));
  if (!allowed) {
    return {
      success: false as const,
      statusCode: 403,
      message: "You do not have permission for this action",
    };
  }
  return { success: true as const, payload: auth.payload };
};

const handleError = (res: Response, error: unknown, fallbackMessage: string) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(
      res,
      serviceError.message,
      serviceError.statusCode,
      serviceError.details,
    );
  }
  console.error("[vendor]", error);
  return sendError(res, fallbackMessage, 500);
};

class VendorController {
  listVendors = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = listVendorsQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendError(res, "Invalid query", 400);
    try {
      const vendors = await vendorService.listVendors(parsed.data);
      return sendSuccess(res, vendors);
    } catch (error) {
      return handleError(res, error, "Failed to list vendors");
    }
  };

  getVendor = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const id = String(req.params.id || "");
    if (!id) return sendError(res, "Invalid id", 400);
    try {
      const vendor = await vendorService.getVendor(id);
      return sendSuccess(res, vendor);
    } catch (error) {
      return handleError(res, error, "Failed to fetch vendor");
    }
  };

  createVendor = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = vendorSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(parsed.error.issues),
      );
    }
    try {
      const vendor = await vendorService.createVendor(parsed.data);
      return sendSuccess(res, vendor, "Vendor created", 201);
    } catch (error) {
      return handleError(res, error, "Failed to create vendor");
    }
  };

  updateVendor = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const id = String(req.params.id || "");
    if (!id) return sendError(res, "Invalid id", 400);

    const parsed = vendorUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(parsed.error.issues),
      );
    }
    try {
      const vendor = await vendorService.updateVendor(id, parsed.data);
      return sendSuccess(res, vendor, "Vendor updated");
    } catch (error) {
      return handleError(res, error, "Failed to update vendor");
    }
  };

  getVendorBalance = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const id = String(req.params.id || "");
    if (!id) return sendError(res, "Invalid id", 400);
    try {
      const balance = await vendorService.getVendorBalance(id);
      return sendSuccess(res, balance);
    } catch (error) {
      return handleError(res, error, "Failed to fetch vendor balance");
    }
  };

  deleteVendor = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const id = String(req.params.id || "");
    if (!id) return sendError(res, "Invalid id", 400);
    try {
      const result = await vendorService.deleteVendor(id);
      return sendSuccess(res, null, result.message);
    } catch (error) {
      return handleError(res, error, "Failed to delete vendor");
    }
  };
}

export const vendorController = new VendorController();
