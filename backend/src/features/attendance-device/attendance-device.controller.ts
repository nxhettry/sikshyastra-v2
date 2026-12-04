import { Request, Response } from "express";
import { ZodIssue, ZodType } from "zod";
import { csvRow } from "../../lib/csv";
import { toNepalDateTimeString } from "../../lib/nepal-time";
import {
  autoMatchQuerySchema,
  bulkLinkSchema,
  bulkUnlinkSchema,
  createLinkSchema,
  gridQuerySchema,
  gridSaveSchema,
  listDeviceIdsQuerySchema,
  listPunchesQuerySchema,
  listUnlinkedUsersQuerySchema,
  punchFiltersSchema,
  searchPeopleQuerySchema,
  unlinkedUsersExportQuerySchema,
  updateLinkSchema,
  userIdParamSchema,
} from "./attendance-device.dto";
import { PersonView } from "./attendance-device.repo";
import { attendanceDeviceService as service, ServiceError } from "./attendance-device.service";

const sendSuccess = <T>(res: Response, data: T | null, message = "Success", statusCode = 200) =>
  res.status(statusCode).json({ success: true, message, data });

const sendError = (res: Response, message: string, statusCode = 500, errors?: unknown) =>
  res.status(statusCode).json({ success: false, message, error: errors, data: null });

const mapZodErrors = (issues: ZodIssue[]) =>
  issues.map((err) => ({ field: err.path.join("."), message: err.message }));

const handleServiceError = (res: Response, error: unknown, fallbackMessage: string) => {
  const serviceError = error as ServiceError;
  if (serviceError.statusCode) {
    return sendError(res, serviceError.message, serviceError.statusCode, serviceError.details);
  }
  return sendError(res, fallbackMessage, 500, error instanceof Error ? error.message : undefined);
};

const run = async <S extends ZodType, R>(
  res: Response,
  schema: S,
  input: unknown,
  work: (data: S["_output"]) => Promise<R>,
  messages: { success: string; failure: string }
) => {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
  try {
    return sendSuccess(res, await work(parsed.data), messages.success);
  } catch (error) {
    return handleServiceError(res, error, messages.failure);
  }
};

const startCsv = (res: Response, filename: string, header: string[]) => {
  res.status(200);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.write("﻿" + csvRow(header));
};

const personPlace = (person: PersonView | null) =>
  person
    ? [person.className, person.sectionName].filter(Boolean).join(" / ") || person.departmentName || ""
    : "";

const actor = (req: Request) => req.auth!.userId;

class AttendanceDeviceController {
  async summary(_req: Request, res: Response) {
    try {
      return sendSuccess(res, await service.summary(), "Device summary fetched");
    } catch (error) {
      return handleServiceError(res, error, "Failed to fetch device summary");
    }
  }

  listPunches(req: Request, res: Response) {
    return run(res, listPunchesQuerySchema, req.query, (query) => service.listPunches(query), {
      success: "Punches fetched",
      failure: "Failed to fetch punches",
    });
  }

  async exportPunches(req: Request, res: Response) {
    const parsed = punchFiltersSchema.safeParse(req.query);
    if (!parsed.success) return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));

    const batches = service.exportPunches(parsed.data);
    let first: Awaited<ReturnType<typeof batches.next>>;
    try {
      // Pulling the first batch before writing headers lets validation errors still return JSON.
      first = await batches.next();
    } catch (error) {
      return handleServiceError(res, error, "Failed to export punches");
    }

    startCsv(res, "punches.csv", [
      "Time (Nepal)", "Device time (Nepal)", "Device ID", "Name on device", "Device", "Person", "Role", "Class / Department",
      "Punch state", "Verify type",
    ]);
    try {
      for (let batch = first; !batch.done; batch = await batches.next()) {
        for (const row of batch.value) {
          res.write(
            csvRow([
              toNepalDateTimeString(row.timestamp),
              row.deviceTime && toNepalDateTimeString(row.deviceTime),
              row.deviceUserId, row.deviceName, row.deviceSerial,
              row.user?.fullname, row.user?.role, personPlace(row.user), row.punchState, row.verifyType,
            ])
          );
        }
      }
    } finally {
      res.end();
    }
  }

  listDeviceIds(req: Request, res: Response) {
    return run(res, listDeviceIdsQuerySchema, req.query, (query) => service.listDeviceIds(query), {
      success: "Device IDs fetched",
      failure: "Failed to fetch device IDs",
    });
  }

  autoMatch(req: Request, res: Response) {
    return run(res, autoMatchQuerySchema, req.query, (query) => service.autoMatch(query), {
      success: "Name matches fetched",
      failure: "Failed to match names",
    });
  }

  listUnlinkedUsers(req: Request, res: Response) {
    return run(res, listUnlinkedUsersQuerySchema, req.query, (query) => service.listUnlinkedUsers(query), {
      success: "Unlinked people fetched",
      failure: "Failed to fetch unlinked people",
    });
  }

  async exportUnlinkedUsers(req: Request, res: Response) {
    const parsed = unlinkedUsersExportQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));

    let people: PersonView[];
    try {
      people = await service.exportUnlinkedUsers(parsed.data);
    } catch (error) {
      return handleServiceError(res, error, "Failed to export unlinked people");
    }

    startCsv(res, `unlinked-${parsed.data.type}.csv`, [
      "Name", "Role", "Admission no. / Username", "Roll no.", "Class / Department", "Device ID",
    ]);
    for (const person of people) {
      res.write(
        csvRow([
          person.fullname, person.role, person.admissionNumber ?? person.username, person.rollNumber,
          personPlace(person), "",
        ])
      );
    }
    res.end();
  }

  searchPeople(req: Request, res: Response) {
    return run(res, searchPeopleQuerySchema, req.query, (query) => service.searchPeople(query), {
      success: "People fetched",
      failure: "Failed to search people",
    });
  }

  getGrid(req: Request, res: Response) {
    return run(res, gridQuerySchema, req.query, (query) => service.getGrid(query), {
      success: "Grid fetched",
      failure: "Failed to fetch grid",
    });
  }

  saveGrid(req: Request, res: Response) {
    return run(res, gridSaveSchema, req.body, (dto) => service.saveGrid(dto, actor(req)), {
      success: "Device IDs saved",
      failure: "Failed to save device IDs",
    });
  }

  createLink(req: Request, res: Response) {
    return run(res, createLinkSchema, req.body, (dto) => service.createLink(dto, actor(req)), {
      success: "Device ID linked",
      failure: "Failed to link device ID",
    });
  }

  updateLink(req: Request, res: Response) {
    const params = userIdParamSchema.safeParse(req.params);
    if (!params.success) return sendError(res, "Invalid person ID", 400);
    return run(res, updateLinkSchema, req.body, (dto) => service.updateLink(params.data.userId, dto, actor(req)), {
      success: "Device link updated",
      failure: "Failed to update device link",
    });
  }

  deleteLink(req: Request, res: Response) {
    return run(res, userIdParamSchema, req.params, ({ userId }) => service.deleteLink(userId, actor(req)), {
      success: "Device ID unlinked",
      failure: "Failed to unlink device ID",
    });
  }

  bulkLink(req: Request, res: Response) {
    return run(res, bulkLinkSchema, req.body, (dto) => service.bulkLink(dto, actor(req)), {
      success: "Bulk link processed",
      failure: "Failed to process bulk link",
    });
  }

  bulkUnlink(req: Request, res: Response) {
    return run(res, bulkUnlinkSchema, req.body, (dto) => service.bulkUnlink(dto, actor(req)), {
      success: "Bulk unlink processed",
      failure: "Failed to process bulk unlink",
    });
  }
}

export const attendanceDeviceController = new AttendanceDeviceController();
