import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodIssue } from "zod";
import {
  bulkAssetRowsSchema,
  createAssetSchema,
  disposeAssetSchema,
  listAssetsQuerySchema,
  runDepreciationSchema,
} from "./asset.dto";
import { tokenPayloadSchema } from "./general-ledger.dto";
import { ServiceError } from "./service-error";
import { assetService } from "./asset.service";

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
  console.error("[asset]", error);
  return sendError(res, fallbackMessage, 500);
};

class AssetController {
  listAssets = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = listAssetsQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendError(res, "Invalid query", 400);
    try {
      const assets = await assetService.listAssets(parsed.data);
      return sendSuccess(res, assets);
    } catch (error) {
      return handleError(res, error, "Failed to list assets");
    }
  };

  getAsset = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const id = String(req.params.id || "");
    if (!id) return sendError(res, "Invalid id", 400);
    try {
      const asset = await assetService.getAsset(id);
      return sendSuccess(res, asset);
    } catch (error) {
      return handleError(res, error, "Failed to fetch asset");
    }
  };

  createAsset = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = createAssetSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const asset = await assetService.createAsset(auth.payload.userId, parsed.data);
      return sendSuccess(res, asset, "Asset registered", 201);
    } catch (error) {
      return handleError(res, error, "Failed to register asset");
    }
  };

  runDepreciation = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = runDepreciationSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const result = await assetService.runDepreciation(auth.payload.userId, parsed.data);
      return sendSuccess(res, result, "Depreciation posted", 201);
    } catch (error) {
      return handleError(res, error, "Failed to run depreciation");
    }
  };

  bulkValidateAssets = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = bulkAssetRowsSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const result = await assetService.bulkValidateAssets(parsed.data.rows);
      return sendSuccess(res, result);
    } catch (error) {
      return handleError(res, error, "Failed to validate assets");
    }
  };

  bulkCommitAssets = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = bulkAssetRowsSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const result = await assetService.bulkCommitAssets(auth.payload.userId, parsed.data.rows);
      return sendSuccess(res, result, "Assets imported", 201);
    } catch (error) {
      return handleError(res, error, "Failed to import assets");
    }
  };

  disposeAsset = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const id = String(req.params.id || "");
    if (!id) return sendError(res, "Invalid id", 400);

    const parsed = disposeAssetSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }
    try {
      const asset = await assetService.disposeAsset(auth.payload.userId, id, parsed.data);
      return sendSuccess(res, asset, "Asset disposed");
    } catch (error) {
      return handleError(res, error, "Failed to dispose asset");
    }
  };

}

export const assetController = new AssetController();
