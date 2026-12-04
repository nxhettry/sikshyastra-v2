import { Request, Response } from "express";
import { handleServiceError, sendError, sendSuccess, sendValidationError } from "../../lib/http-response";
import {
  bulkCreateCalendarEventsSchema,
  calendarEventIdSchema,
  createCalendarEventSchema,
  listCalendarEventsQuerySchema,
  updateCalendarEventSchema,
} from "./calendar.dto";
import { calendarService, Viewer } from "./calendar.service";

const viewerOf = (req: Request): Viewer => ({
  userId: req.auth!.userId,
  role: req.auth!.role,
  permissions: req.auth!.permissions,
});

class CalendarController {
  async list(req: Request, res: Response) {
    const query = listCalendarEventsQuerySchema.safeParse(req.query);
    if (!query.success) return sendValidationError(res, query.error.issues);
    try {
      return sendSuccess(res, await calendarService.list(viewerOf(req), query.data), "Calendar fetched");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch calendar");
    }
  }

  async create(req: Request, res: Response) {
    const body = createCalendarEventSchema.safeParse(req.body);
    if (!body.success) return sendValidationError(res, body.error.issues);
    try {
      return sendSuccess(res, await calendarService.create(viewerOf(req), body.data), "Event added", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to add event");
    }
  }

  async bulkCreate(req: Request, res: Response) {
    const body = bulkCreateCalendarEventsSchema.safeParse(req.body);
    if (!body.success) return sendValidationError(res, body.error.issues);
    try {
      return sendSuccess(res, await calendarService.bulkCreate(viewerOf(req), body.data), "Events imported", 201);
    } catch (error) {
      return handleServiceError(res, error, "Failed to import events");
    }
  }

  async update(req: Request, res: Response) {
    const id = calendarEventIdSchema.safeParse(req.params.id);
    if (!id.success) return sendError(res, "Invalid event ID format", 400);
    const body = updateCalendarEventSchema.safeParse(req.body);
    if (!body.success) return sendValidationError(res, body.error.issues);
    try {
      return sendSuccess(res, await calendarService.update(id.data, body.data), "Event updated");
    } catch (error) {
      return handleServiceError(res, error, "Failed to update event");
    }
  }

  async delete(req: Request, res: Response) {
    const id = calendarEventIdSchema.safeParse(req.params.id);
    if (!id.success) return sendError(res, "Invalid event ID format", 400);
    try {
      return sendSuccess(res, await calendarService.delete(id.data), "Event deleted");
    } catch (error) {
      return handleServiceError(res, error, "Failed to delete event");
    }
  }
}

export const calendarController = new CalendarController();
