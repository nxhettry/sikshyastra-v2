import { z } from "zod";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const PAGE_SIZE_MAX = 200;
export const MAX_RANGE_DAYS = 366;
export const BULK_ROWS_MAX = 2000;

const dateOnly = z.string().regex(DATE_PATTERN, "Expected YYYY-MM-DD");
const optionalId = z.string().uuid().optional();
const optionalSearch = z.string().trim().max(100).optional().transform((value) => value || undefined);
const deviceUserId = z.string().trim().min(1, "Device ID is required").max(32);

export const linkedFilterSchema = z.enum(["all", "linked", "unlinked"]).default("all");
export const personTypeSchema = z.enum(["student", "staff"]);

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(PAGE_SIZE_MAX).default(25),
});

export const personScopeSchema = z.object({
  type: personTypeSchema.optional(),
  role: z.string().trim().min(1).max(32).optional(),
  classId: optionalId,
  sectionId: optionalId,
  departmentId: optionalId,
  search: optionalSearch,
});

export const punchFiltersSchema = personScopeSchema.extend({
  from: dateOnly.optional(),
  to: dateOnly.optional(),
  deviceSerial: z.string().trim().min(1).max(64).optional(),
  linked: linkedFilterSchema,
  deviceUserId: deviceUserId.optional(),
  userId: optionalId,
  sort: z.enum(["asc", "desc"]).default("desc"),
});

export const listPunchesQuerySchema = punchFiltersSchema.merge(paginationSchema);

export const listDeviceIdsQuerySchema = paginationSchema.extend({
  linked: linkedFilterSchema,
  search: optionalSearch,
  deviceSerial: z.string().trim().min(1).max(64).optional(),
});

export const listUnlinkedUsersQuerySchema = personScopeSchema
  .extend({ type: personTypeSchema })
  .merge(paginationSchema);

export const unlinkedUsersExportQuerySchema = personScopeSchema.extend({ type: personTypeSchema });

export const searchPeopleQuerySchema = personScopeSchema.extend({
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const autoMatchQuerySchema = personScopeSchema.omit({ search: true, role: true });

export const gridQuerySchema = z
  .object({ classId: optionalId, sectionId: optionalId })
  .refine((value) => value.classId || value.sectionId, { message: "classId or sectionId is required" });

// "all" moves every punch; a date moves punches from the start of that Nepal day.
const reassignFromSchema = z.union([z.literal("all"), dateOnly]).optional();

export const createLinkSchema = z.object({
  deviceUserId,
  userId: z.string().uuid(),
});

export const updateLinkSchema = z
  .object({
    deviceUserId: deviceUserId.optional(),
    newUserId: z.string().uuid().optional(),
    reassignFrom: reassignFromSchema,
  })
  .refine((value) => Boolean(value.deviceUserId) !== Boolean(value.newUserId), {
    message: "Provide either deviceUserId or newUserId",
  });

export const userIdParamSchema = z.object({ userId: z.string().uuid() });

export const bulkLinkSchema = z.object({
  rows: z
    .array(
      z
        .object({
          deviceUserId,
          userId: z.string().uuid().optional(),
          userIdentifier: z.string().trim().min(1).max(100).optional(),
        })
        .refine((row) => row.userId || row.userIdentifier, { message: "userId or userIdentifier is required" })
    )
    .min(1)
    .max(BULK_ROWS_MAX),
  confirm: z.boolean().default(false),
});

export const gridSaveSchema = z.object({
  rows: z
    .array(z.object({ userId: z.string().uuid(), deviceUserId: deviceUserId.nullable() }))
    .min(1)
    .max(BULK_ROWS_MAX),
  reassignFrom: reassignFromSchema,
  confirm: z.boolean().default(false),
});

export const bulkUnlinkSchema = autoMatchQuerySchema
  .extend({
    userIds: z.array(z.string().uuid()).min(1).max(BULK_ROWS_MAX).optional(),
    confirm: z.boolean().default(false),
  })
  .refine((value) => value.userIds || value.classId || value.sectionId || value.departmentId || value.type, {
    message: "Select people or a class, section, department or type",
  });

export type LinkedFilter = z.infer<typeof linkedFilterSchema>;
export type PersonType = z.infer<typeof personTypeSchema>;
export type PersonScope = z.infer<typeof personScopeSchema>;
export type PunchFilters = z.infer<typeof punchFiltersSchema>;
export type ListPunchesQuery = z.infer<typeof listPunchesQuerySchema>;
export type ListDeviceIdsQuery = z.infer<typeof listDeviceIdsQuerySchema>;
export type ListUnlinkedUsersQuery = z.infer<typeof listUnlinkedUsersQuerySchema>;
export type SearchPeopleQuery = z.infer<typeof searchPeopleQuerySchema>;
export type AutoMatchQuery = z.infer<typeof autoMatchQuerySchema>;
export type GridQuery = z.infer<typeof gridQuerySchema>;
export type CreateLinkDto = z.infer<typeof createLinkSchema>;
export type UpdateLinkDto = z.infer<typeof updateLinkSchema>;
export type BulkLinkDto = z.infer<typeof bulkLinkSchema>;
export type GridSaveDto = z.infer<typeof gridSaveSchema>;
export type BulkUnlinkDto = z.infer<typeof bulkUnlinkSchema>;
