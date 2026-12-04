import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodIssue } from "zod";
import {
  adjustInventorySchema,
  inventoryItemSchema,
  inventoryItemUpdateSchema,
  listInventoryItemsQuerySchema,
  listMovementsQuerySchema,
  receiveInventorySchema,
} from "./inventory.dto";
import { tokenPayloadSchema } from "./general-ledger.dto";
import { ServiceError } from "./general-ledger.service";
import { inventoryService } from "./inventory.service";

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
  console.error("[inventory]", error);
  return sendError(res, fallbackMessage, 500);
};

class InventoryController {
  listItems = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = listInventoryItemsQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendError(res, "Invalid query", 400);
    try {
      const items = await inventoryService.listItems(parsed.data);
      return sendSuccess(res, items);
    } catch (error) {
      return handleError(res, error, "Failed to list inventory items");
    }
  };

  getItem = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const id = String(req.params.id || "");
    if (!id) return sendError(res, "Invalid id", 400);
    try {
      const item = await inventoryService.getItem(id);
      return sendSuccess(res, item);
    } catch (error) {
      return handleError(res, error, "Failed to fetch inventory item");
    }
  };

  createItem = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = inventoryItemSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(parsed.error.issues),
      );
    }
    try {
      const item = await inventoryService.createItem(parsed.data);
      return sendSuccess(res, item, "Inventory item created", 201);
    } catch (error) {
      return handleError(res, error, "Failed to create inventory item");
    }
  };

  updateItem = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const id = String(req.params.id || "");
    if (!id) return sendError(res, "Invalid id", 400);

    const parsed = inventoryItemUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(parsed.error.issues),
      );
    }
    try {
      const item = await inventoryService.updateItem(id, parsed.data);
      return sendSuccess(res, item, "Inventory item updated");
    } catch (error) {
      return handleError(res, error, "Failed to update inventory item");
    }
  };

  deleteItem = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const id = String(req.params.id || "");
    if (!id) return sendError(res, "Invalid id", 400);
    try {
      const result = await inventoryService.deleteItem(id);
      return sendSuccess(res, null, result.message);
    } catch (error) {
      return handleError(res, error, "Failed to delete inventory item");
    }
  };

  receive = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = receiveInventorySchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(parsed.error.issues),
      );
    }
    try {
      const result = await inventoryService.receiveInventory(
        auth.payload.userId,
        parsed.data,
      );
      return sendSuccess(res, result, "Stock received", 201);
    } catch (error) {
      return handleError(res, error, "Failed to receive stock");
    }
  };

  adjust = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, WRITE_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const parsed = adjustInventorySchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        "Validation failed",
        400,
        mapZodErrors(parsed.error.issues),
      );
    }
    try {
      const result = await inventoryService.adjustInventory(
        auth.payload.userId,
        parsed.data,
      );
      return sendSuccess(res, result, "Stock adjusted", 201);
    } catch (error) {
      return handleError(res, error, "Failed to adjust stock");
    }
  };

  listMovements = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const id = String(req.params.id || "");
    if (!id) return sendError(res, "Invalid id", 400);

    const parsed = listMovementsQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendError(res, "Invalid query", 400);
    try {
      const movements = await inventoryService.listMovements(id, parsed.data);
      return sendSuccess(res, movements);
    } catch (error) {
      return handleError(res, error, "Failed to list inventory movements");
    }
  };

  listBatches = async (req: Request, res: Response) => {
    const auth = enforcePermissions(req, VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);

    const id = String(req.params.id || "");
    if (!id) return sendError(res, "Invalid id", 400);
    try {
      const batches = await inventoryService.listBatches(id);
      return sendSuccess(res, batches);
    } catch (error) {
      return handleError(res, error, "Failed to list inventory batches");
    }
  };
}

export const inventoryController = new InventoryController();
