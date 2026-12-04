import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodIssue } from "zod";
import {
  addStopSchema,
  assignStaffSchema,
  billSubscriptionsSchema,
  bulkFareInputSchema,
  fareInputSchema,
  idParamSchema,
  locationFiltersSchema,
  locationInputSchema,
  locationUpdateSchema,
  reorderStopsSchema,
  routeFiltersSchema,
  routeIdParamSchema,
  routeInputSchema,
  routeStopIdParamSchema,
  routeUpdateSchema,
  staffFiltersSchema,
  staffInputSchema,
  staffUpdateSchema,
  subscriptionFiltersSchema,
  subscriptionInputSchema,
  subscriptionUpdateSchema,
  tokenPayloadSchema,
  updateStopSchema,
  vehicleFiltersSchema,
  vehicleInputSchema,
  vehicleUpdateSchema,
} from "./transport.dto";
import {
  ServiceError,
  createServiceError,
  transportService,
} from "./transport.service";

const sendSuccess = <T>(
  res: Response,
  data: T | null,
  message = "Success",
  statusCode = 200
) => res.status(statusCode).json({ success: true, message, data });

const sendError = (
  res: Response,
  message: string,
  statusCode = 500,
  errors?: unknown
) =>
  res.status(statusCode).json({
    success: false,
    message,
    error: errors,
    data: null,
  });

const mapZodErrors = (issues: ZodIssue[]) =>
  issues.map((i) => ({ field: i.path.join("."), message: i.message }));

const readAccessToken = (req: Request): string | null => {
  const raw = req.headers.cookie;
  if (!raw) return null;
  for (const cookie of raw.split(";")) {
    const trimmed = cookie.trim();
    if (!trimmed.startsWith("accessToken=")) continue;
    const token = trimmed.slice("accessToken=".length);
    return token ? decodeURIComponent(token) : null;
  }
  return null;
};

const getAuthenticatedUser = (req: Request) => {
  const token = readAccessToken(req);
  if (!token) {
    return { success: false as const, statusCode: 401, message: "Authentication required" };
  }
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return { success: false as const, statusCode: 500, message: "JWT_SECRET is not defined" };
  }
  let decoded: unknown;
  try {
    decoded = jwt.verify(token, secret);
  } catch {
    return { success: false as const, statusCode: 401, message: "Invalid or expired token" };
  }
  const parsed = tokenPayloadSchema.safeParse(decoded);
  if (!parsed.success) {
    return { success: false as const, statusCode: 401, message: "Invalid or expired token" };
  }
  return {
    success: true as const,
    payload: parsed.data,
    permissions: transportService.getPermissionsForRole(
      parsed.data.role,
      parsed.data.permissions
    ),
  };
};

const enforce = (req: Request, required: string[]) => {
  const auth = getAuthenticatedUser(req);
  if (!auth.success) return auth;
  if (!transportService.hasAnyPermission(auth.payload.role, auth.permissions, required)) {
    return {
      success: false as const,
      statusCode: 403,
      message: "You do not have permission for this action",
    };
  }
  return { success: true as const, userId: auth.payload.userId };
};

const handleError = (res: Response, error: unknown, fallback: string) => {
  const svc = error as ServiceError;
  if (svc.statusCode) return sendError(res, svc.message, svc.statusCode, svc.details);
  return sendError(res, fallback, 500, error);
};

class TransportController {
  // ── Locations ───────────────────────────────────────────────────────────
  async listLocations(req: Request, res: Response) {
    const auth = enforce(req, ["transport:view", "transport:locations:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsed = locationFiltersSchema.safeParse(req.query);
    if (!parsed.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    try {
      const out = await transportService.listLocations(parsed.data);
      return sendSuccess(res, out, "Locations fetched successfully");
    } catch (e) {
      return handleError(res, e, "Failed to fetch locations");
    }
  }

  async createLocation(req: Request, res: Response) {
    const auth = enforce(req, ["transport:locations:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsed = locationInputSchema.safeParse(req.body);
    if (!parsed.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    try {
      const out = await transportService.createLocation(parsed.data);
      return sendSuccess(res, out, "Location created successfully", 201);
    } catch (e) {
      return handleError(res, e, "Failed to create location");
    }
  }

  async updateLocation(req: Request, res: Response) {
    const auth = enforce(req, ["transport:locations:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = idParamSchema.safeParse(req.params);
    if (!parsedParams.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    const parsed = locationUpdateSchema.safeParse(req.body);
    if (!parsed.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    try {
      const out = await transportService.updateLocation(parsedParams.data.id, parsed.data);
      return sendSuccess(res, out, "Location updated successfully");
    } catch (e) {
      return handleError(res, e, "Failed to update location");
    }
  }

  async deleteLocation(req: Request, res: Response) {
    const auth = enforce(req, ["transport:locations:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = idParamSchema.safeParse(req.params);
    if (!parsedParams.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    try {
      await transportService.deleteLocation(parsedParams.data.id);
      return sendSuccess(res, null, "Location deleted successfully");
    } catch (e) {
      return handleError(res, e, "Failed to delete location");
    }
  }

  // ── Routes ──────────────────────────────────────────────────────────────
  async listRoutes(req: Request, res: Response) {
    const auth = enforce(req, ["transport:view", "transport:routes:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsed = routeFiltersSchema.safeParse(req.query);
    if (!parsed.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    try {
      const out = await transportService.listRoutes(parsed.data);
      return sendSuccess(res, out, "Routes fetched successfully");
    } catch (e) {
      return handleError(res, e, "Failed to fetch routes");
    }
  }

  async getRouteDetail(req: Request, res: Response) {
    const auth = enforce(req, ["transport:view", "transport:routes:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = idParamSchema.safeParse(req.params);
    if (!parsedParams.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    try {
      const out = await transportService.getRouteDetail(parsedParams.data.id);
      return sendSuccess(res, out, "Route fetched successfully");
    } catch (e) {
      return handleError(res, e, "Failed to fetch route");
    }
  }

  async createRoute(req: Request, res: Response) {
    const auth = enforce(req, ["transport:routes:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsed = routeInputSchema.safeParse(req.body);
    if (!parsed.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    try {
      const out = await transportService.createRoute(parsed.data);
      return sendSuccess(res, out, "Route created successfully", 201);
    } catch (e) {
      return handleError(res, e, "Failed to create route");
    }
  }

  async updateRoute(req: Request, res: Response) {
    const auth = enforce(req, ["transport:routes:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = idParamSchema.safeParse(req.params);
    if (!parsedParams.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    const parsed = routeUpdateSchema.safeParse(req.body);
    if (!parsed.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    try {
      const out = await transportService.updateRoute(parsedParams.data.id, parsed.data);
      return sendSuccess(res, out, "Route updated successfully");
    } catch (e) {
      return handleError(res, e, "Failed to update route");
    }
  }

  async deleteRoute(req: Request, res: Response) {
    const auth = enforce(req, ["transport:routes:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = idParamSchema.safeParse(req.params);
    if (!parsedParams.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    try {
      await transportService.deleteRoute(parsedParams.data.id);
      return sendSuccess(res, null, "Route deleted successfully");
    } catch (e) {
      return handleError(res, e, "Failed to delete route");
    }
  }

  // ── Stops ───────────────────────────────────────────────────────────────
  async addStop(req: Request, res: Response) {
    const auth = enforce(req, ["transport:routes:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = routeIdParamSchema.safeParse(req.params);
    if (!parsedParams.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    const parsed = addStopSchema.safeParse(req.body);
    if (!parsed.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    try {
      const out = await transportService.addStop(parsedParams.data.routeId, parsed.data);
      return sendSuccess(res, out, "Stop added successfully", 201);
    } catch (e) {
      return handleError(res, e, "Failed to add stop");
    }
  }

  async updateStop(req: Request, res: Response) {
    const auth = enforce(req, ["transport:routes:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = routeStopIdParamSchema.safeParse(req.params);
    if (!parsedParams.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    const parsed = updateStopSchema.safeParse(req.body);
    if (!parsed.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    try {
      const out = await transportService.updateStop(
        parsedParams.data.routeId,
        parsedParams.data.stopId,
        parsed.data
      );
      return sendSuccess(res, out, "Stop updated successfully");
    } catch (e) {
      return handleError(res, e, "Failed to update stop");
    }
  }

  async reorderStops(req: Request, res: Response) {
    const auth = enforce(req, ["transport:routes:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = routeIdParamSchema.safeParse(req.params);
    if (!parsedParams.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    const parsed = reorderStopsSchema.safeParse(req.body);
    if (!parsed.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    try {
      const out = await transportService.reorderStops(
        parsedParams.data.routeId,
        parsed.data
      );
      return sendSuccess(res, out, "Stops reordered");
    } catch (e) {
      return handleError(res, e, "Failed to reorder stops");
    }
  }

  async deleteStop(req: Request, res: Response) {
    const auth = enforce(req, ["transport:routes:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = routeStopIdParamSchema.safeParse(req.params);
    if (!parsedParams.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    try {
      await transportService.deleteStop(
        parsedParams.data.routeId,
        parsedParams.data.stopId
      );
      return sendSuccess(res, null, "Stop removed");
    } catch (e) {
      return handleError(res, e, "Failed to remove stop");
    }
  }

  // ── Fares ───────────────────────────────────────────────────────────────
  async upsertFare(req: Request, res: Response) {
    const auth = enforce(req, ["transport:routes:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = routeIdParamSchema.safeParse(req.params);
    if (!parsedParams.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    const parsed = fareInputSchema.safeParse(req.body);
    if (!parsed.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    try {
      const out = await transportService.upsertFare(
        parsedParams.data.routeId,
        parsed.data
      );
      return sendSuccess(res, out, "Fare saved");
    } catch (e) {
      return handleError(res, e, "Failed to save fare");
    }
  }

  async upsertFaresBulk(req: Request, res: Response) {
    const auth = enforce(req, ["transport:routes:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = routeIdParamSchema.safeParse(req.params);
    if (!parsedParams.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    const parsed = bulkFareInputSchema.safeParse(req.body);
    if (!parsed.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    try {
      const out = await transportService.upsertFaresBulk(
        parsedParams.data.routeId,
        parsed.data
      );
      return sendSuccess(res, out, "Fares saved");
    } catch (e) {
      return handleError(res, e, "Failed to save fares");
    }
  }

  async deleteFare(req: Request, res: Response) {
    const auth = enforce(req, ["transport:routes:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const routeId = typeof req.params.routeId === "string" ? req.params.routeId : "";
    const fareId = typeof req.params.fareId === "string" ? req.params.fareId : "";
    if (!routeId || !fareId)
      return sendError(res, "Invalid identifiers", 400);
    try {
      await transportService.deleteFare(routeId, fareId);
      return sendSuccess(res, null, "Fare removed");
    } catch (e) {
      return handleError(res, e, "Failed to remove fare");
    }
  }

  // ── Vehicles ────────────────────────────────────────────────────────────
  async listVehicles(req: Request, res: Response) {
    const auth = enforce(req, ["transport:view", "transport:vehicles:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsed = vehicleFiltersSchema.safeParse(req.query);
    if (!parsed.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    try {
      const out = await transportService.listVehicles(parsed.data);
      return sendSuccess(res, out, "Vehicles fetched");
    } catch (e) {
      return handleError(res, e, "Failed to fetch vehicles");
    }
  }

  async createVehicle(req: Request, res: Response) {
    const auth = enforce(req, ["transport:vehicles:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsed = vehicleInputSchema.safeParse(req.body);
    if (!parsed.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    try {
      const out = await transportService.createVehicle(parsed.data);
      return sendSuccess(res, out, "Vehicle created", 201);
    } catch (e) {
      return handleError(res, e, "Failed to create vehicle");
    }
  }

  async updateVehicle(req: Request, res: Response) {
    const auth = enforce(req, ["transport:vehicles:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = idParamSchema.safeParse(req.params);
    if (!parsedParams.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    const parsed = vehicleUpdateSchema.safeParse(req.body);
    if (!parsed.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    try {
      const out = await transportService.updateVehicle(parsedParams.data.id, parsed.data);
      return sendSuccess(res, out, "Vehicle updated");
    } catch (e) {
      return handleError(res, e, "Failed to update vehicle");
    }
  }

  async deleteVehicle(req: Request, res: Response) {
    const auth = enforce(req, ["transport:vehicles:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = idParamSchema.safeParse(req.params);
    if (!parsedParams.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    try {
      await transportService.deleteVehicle(parsedParams.data.id);
      return sendSuccess(res, null, "Vehicle deleted");
    } catch (e) {
      return handleError(res, e, "Failed to delete vehicle");
    }
  }

  // ── Staff ───────────────────────────────────────────────────────────────
  async listStaff(req: Request, res: Response) {
    const auth = enforce(req, ["transport:view", "transport:staff:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsed = staffFiltersSchema.safeParse(req.query);
    if (!parsed.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    try {
      const out = await transportService.listStaff(parsed.data);
      return sendSuccess(res, out, "Staff fetched");
    } catch (e) {
      return handleError(res, e, "Failed to fetch staff");
    }
  }

  async createStaff(req: Request, res: Response) {
    const auth = enforce(req, ["transport:staff:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsed = staffInputSchema.safeParse(req.body);
    if (!parsed.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    try {
      const out = await transportService.createStaff(parsed.data, auth.userId);
      return sendSuccess(res, out, "Staff created", 201);
    } catch (e) {
      return handleError(res, e, "Failed to create staff");
    }
  }

  async updateStaff(req: Request, res: Response) {
    const auth = enforce(req, ["transport:staff:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = idParamSchema.safeParse(req.params);
    if (!parsedParams.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    const parsed = staffUpdateSchema.safeParse(req.body);
    if (!parsed.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    try {
      const out = await transportService.updateStaff(parsedParams.data.id, parsed.data);
      return sendSuccess(res, out, "Staff updated");
    } catch (e) {
      return handleError(res, e, "Failed to update staff");
    }
  }

  async deleteStaff(req: Request, res: Response) {
    const auth = enforce(req, ["transport:staff:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = idParamSchema.safeParse(req.params);
    if (!parsedParams.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    try {
      await transportService.deleteStaff(parsedParams.data.id);
      return sendSuccess(res, null, "Staff deleted");
    } catch (e) {
      return handleError(res, e, "Failed to delete staff");
    }
  }

  async assignStaff(req: Request, res: Response) {
    const auth = enforce(req, ["transport:staff:manage", "transport:vehicles:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsed = assignStaffSchema.safeParse(req.body);
    if (!parsed.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    try {
      const out = await transportService.assignStaff(parsed.data);
      return sendSuccess(res, out, "Staff assigned", 201);
    } catch (e) {
      return handleError(res, e, "Failed to assign staff");
    }
  }

  async unassignStaff(req: Request, res: Response) {
    const auth = enforce(req, ["transport:staff:manage", "transport:vehicles:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = idParamSchema.safeParse(req.params);
    if (!parsedParams.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    try {
      const out = await transportService.unassignStaff(parsedParams.data.id);
      return sendSuccess(res, out, "Staff unassigned");
    } catch (e) {
      return handleError(res, e, "Failed to unassign staff");
    }
  }

  // ── Subscriptions + billing ─────────────────────────────────────────────
  async listSubscriptions(req: Request, res: Response) {
    const auth = enforce(req, ["transport:view", "transport:subscriptions:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsed = subscriptionFiltersSchema.safeParse(req.query);
    if (!parsed.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    try {
      const out = await transportService.listSubscriptions(parsed.data);
      return sendSuccess(res, out, "Subscriptions fetched");
    } catch (e) {
      return handleError(res, e, "Failed to fetch subscriptions");
    }
  }

  async createSubscription(req: Request, res: Response) {
    const auth = enforce(req, ["transport:subscriptions:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsed = subscriptionInputSchema.safeParse(req.body);
    if (!parsed.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    try {
      const out = await transportService.createSubscription(parsed.data);
      return sendSuccess(res, out, "Subscription created", 201);
    } catch (e) {
      return handleError(res, e, "Failed to create subscription");
    }
  }

  async updateSubscription(req: Request, res: Response) {
    const auth = enforce(req, ["transport:subscriptions:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = idParamSchema.safeParse(req.params);
    if (!parsedParams.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    const parsed = subscriptionUpdateSchema.safeParse(req.body);
    if (!parsed.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    try {
      const out = await transportService.updateSubscription(
        parsedParams.data.id,
        parsed.data
      );
      return sendSuccess(res, out, "Subscription updated");
    } catch (e) {
      return handleError(res, e, "Failed to update subscription");
    }
  }

  async cancelSubscription(req: Request, res: Response) {
    const auth = enforce(req, ["transport:subscriptions:manage"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = idParamSchema.safeParse(req.params);
    if (!parsedParams.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    try {
      const out = await transportService.cancelSubscription(parsedParams.data.id);
      return sendSuccess(res, out, "Subscription cancelled");
    } catch (e) {
      return handleError(res, e, "Failed to cancel subscription");
    }
  }

  async billSubscriptions(req: Request, res: Response) {
    const auth = enforce(req, ["transport:billing:run"]);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsed = billSubscriptionsSchema.safeParse(req.body);
    if (!parsed.success)
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    try {
      const out = await transportService.billActiveSubscriptions(parsed.data, auth.userId);
      return sendSuccess(res, out, "Subscriptions billed", 201);
    } catch (e) {
      return handleError(res, e, "Failed to bill subscriptions");
    }
  }
}

export const transportController = new TransportController();
// Re-export so other features can throw the same shape.
export { createServiceError as createTransportServiceError };
