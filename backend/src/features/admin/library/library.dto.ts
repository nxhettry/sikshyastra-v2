import { z } from "zod";
import { bulkCell } from "../../../lib/bulk-upload-shared";

export const tokenPayloadSchema = z.object({
  userId: z.string().min(1),
  role: z.string().min(1),
  permissions: z.array(z.string()).optional(),
});

export const libraryBookCopyStatusSchema = z.enum([
  "available",
  "issued",
  "lost",
  "damaged",
  "maintenance",
]);

export const libraryTransactionStatusSchema = z.enum([
  "issued",
  "returned",
  "overdue",
  "lost",
]);

export const listBooksQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().optional().default(""),
  category: z.string().optional(),
});

export const createBookCopySchema = z.object({
  barcode: z.string().min(1),
  status: libraryBookCopyStatusSchema.default("available"),
  condition: z.string().optional(),
  location: z.string().optional(),
  shelfLocation: z.string().optional(),
  notes: z.string().optional(),
  // Acquisition date as an AD "YYYY-MM-DD" calendar day, matching the
  // attendance DTOs. Kept as a string (not z.coerce.date()) so the day is not
  // turned back into a UTC-midnight instant on the way in — see
  // resolveAcquiredAt in the service.
  addedAt: z.string().optional(),
});

export const createBookSchema = z.object({
  title: z.string().min(1),
  author: z.string().min(1),
  isbn: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? value : undefined)),
  category: z.string().min(1),
  description: z.string().optional(),
  publisher: z.string().optional(),
  publishedYear: z.coerce.number().int().min(0).optional(),
  totalPages: z.coerce.number().int().min(1).optional(),
  language: z.string().optional(),
  coverImage: z.string().optional(),
  copies: z.array(createBookCopySchema).optional(),
  quantity: z.coerce.number().int().min(1).max(100).default(1),
});

export const updateBookSchema = createBookSchema;

export const categoryQuerySchema = z.object({
  activeOnly: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true"),
});

export const createCategorySchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

export const listUsersQuerySchema = z.object({
  search: z.string().optional().default(""),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const userSearchQuerySchema = z.object({
  q: z.string().optional().default(""),
});

export const userHistoryQuerySchema = z.object({
  status: libraryTransactionStatusSchema.optional(),
  page: z.coerce.number().int().min(1).max(100).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const listTransactionsQuerySchema = z.object({
  status: libraryTransactionStatusSchema.optional(),
  userId: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const issueTransactionSchema = z.object({
  action: z.literal("issue"),
  userId: z.string().min(1),
  barcode: z.string().min(1),
  dueDate: z.coerce.date(),
  issuerNotes: z.string().optional(),
});

export const returnOutcomeSchema = z.enum([
  "returned",
  "damaged",
  "lost",
]);

export const returnTransactionSchema = z
  .object({
    action: z.literal("return"),
    transactionId: z.string().min(1),
    outcome: returnOutcomeSchema.default("returned"),
    // Overdue fine — if absent, the server computes it from finePerDayRate × overdueDays.
    fineAmount: z.coerce.number().min(0).optional(),
    // Replacement charge for lost or damaged copies.
    replacementCost: z.coerce.number().min(0).optional(),
    // When true the fine + replacement is billed to the student's accounting
    // ledger (default). Set false to record without billing.
    billToStudentLedger: z.boolean().optional().default(true),
    returnNotes: z.string().optional(),
    conditionNotes: z.string().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.outcome === "lost" && (value.replacementCost ?? 0) <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["replacementCost"],
        message: "Replacement cost is required when the book is marked lost",
      });
    }
  });

export const transactionActionSchema = z.discriminatedUnion("action", [
  issueTransactionSchema,
  returnTransactionSchema,
]);

export const payFineSchema = z.object({
  amount: z.coerce.number().positive(),
});

const librarySettingsLibrarySchema = z.object({
  name: z.string(),
  code: z.string(),
  address: z.string(),
  phone: z.string(),
  email: z.string(),
  website: z.string().optional(),
});

const librarySettingsBorrowingSchema = z.object({
  maxBooksPerUser: z.coerce.number().int().min(1),
  defaultLoanPeriodDays: z.coerce.number().int().min(1),
  maxRenewalTimes: z.coerce.number().int().min(0),
  reservationExpiryDays: z.coerce.number().int().min(1),
});

const librarySettingsFinesSchema = z.object({
  enableFines: z.boolean(),
  finePerDayRate: z.coerce.number().min(0),
  maxFineAmount: z.coerce.number().min(0),
  gracePeriodDays: z.coerce.number().int().min(0),
});

const librarySettingsNotificationsSchema = z.object({
  enableEmailNotifications: z.boolean(),
  enableSMSNotifications: z.boolean(),
  dueDateReminderDays: z.coerce.number().int().min(0),
  overdueReminderIntervalDays: z.coerce.number().int().min(1),
});

const librarySettingsSystemSchema = z.object({
  enableBarcodePrinting: z.boolean(),
  defaultBookCondition: z.string(),
  defaultBookLocation: z.string(),
  autoCalculateFines: z.boolean(),
});

export const updateSettingsSchema = z
  .object({
    library: librarySettingsLibrarySchema.partial().optional(),
    borrowing: librarySettingsBorrowingSchema.partial().optional(),
    fines: librarySettingsFinesSchema.partial().optional(),
    notifications: librarySettingsNotificationsSchema.partial().optional(),
    system: librarySettingsSystemSchema.partial().optional(),
  })
  .refine(
    (value) =>
      Boolean(value.library) ||
      Boolean(value.borrowing) ||
      Boolean(value.fines) ||
      Boolean(value.notifications) ||
      Boolean(value.system),
    { message: "At least one settings section must be provided" }
  );

export const barcodeActionSchema = z.object({
  action: z.enum(["generate", "generateSingle", "checkExists"]),
  quantity: z.coerce.number().int().min(1).max(100).optional(),
  barcode: z.string().optional(),
});

export const idParamSchema = z.object({
  id: z.string().min(1),
});

export const barcodeParamSchema = z.object({
  barcode: z.string().min(1),
});

// Bulk import — one book (+ N physical copies) per row. categoryName is
// resolved by name against LibraryCategory; unrecognised names come back
// from bulk-validate as "missing" so the UI can offer to create them before
// re-checking, the same way the student bulk-upload handles a missing class.
export const bulkBookRowSchema = z.object({
  rowNumber: z.coerce.number().int().min(1),
  title: bulkCell,
  author: bulkCell,
  isbn: bulkCell,
  categoryName: bulkCell,
  description: bulkCell,
  publisher: bulkCell,
  publishedYear: bulkCell,
  // Optional BS-calendar alternative to publishedYear. Only one of the two may
  // be filled; a BS year is converted to AD here so LibraryBook.publishedYear
  // stays a single AD Int column.
  publishedYearBs: bulkCell,
  // Acquisition date for every physical copy created from this row, in either
  // calendar. Same one-of-the-two rule as the published year above: the BS cell
  // is YYYY/MM/DD (the shape academic-year's nepaliDateSchema already accepts)
  // and is converted to AD here, so copies stay a single AD calendar day.
  acquisitionDate: bulkCell,
  acquisitionDateBs: bulkCell,
  language: bulkCell,
  quantity: bulkCell,
});
export type BulkBookRow = z.infer<typeof bulkBookRowSchema>;

export const bulkBookRowsSchema = z.object({
  rows: z.array(bulkBookRowSchema).min(1).max(1000),
});

export type ListBooksQueryDto = z.infer<typeof listBooksQuerySchema>;
export type CreateBookDto = z.infer<typeof createBookSchema>;
export type UpdateBookDto = z.infer<typeof updateBookSchema>;
export type CreateCategoryDto = z.infer<typeof createCategorySchema>;
export type ListUsersQueryDto = z.infer<typeof listUsersQuerySchema>;
export type UserHistoryQueryDto = z.infer<typeof userHistoryQuerySchema>;
export type ListTransactionsQueryDto = z.infer<typeof listTransactionsQuerySchema>;
export type TransactionActionDto = z.infer<typeof transactionActionSchema>;
export type UpdateSettingsDto = z.infer<typeof updateSettingsSchema>;
export type BarcodeActionDto = z.infer<typeof barcodeActionSchema>;
