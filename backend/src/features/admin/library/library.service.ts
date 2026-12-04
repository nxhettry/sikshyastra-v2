import { studentRecordsService } from "../../student-records/student-records.service";
import {
  LibraryBookCopyStatus,
  LibraryTransactionStatus,
  Prisma,
} from "@prisma/client";
import {
  BarcodeActionDto,
  BulkBookRow,
  CreateBookDto,
  CreateCategoryDto,
  ListBooksQueryDto,
  ListTransactionsQueryDto,
  ListUsersQueryDto,
  TransactionActionDto,
  UpdateBookDto,
  UpdateSettingsDto,
  UserHistoryQueryDto,
} from "./library.dto";
import {
  libraryBookCopyRepo,
  libraryBookRepo,
  libraryCategoryRepo,
  libraryPrisma,
  librarySettingsRepo,
  libraryTransactionRepo,
  libraryUserRepo,
} from "./library.repo";
import { getCurrentSchoolId } from "../../../lib/tenant-context";
import { nextVoucherNumber } from "../../../lib/voucher-sequence";
import { resolveCurrentFiscalYearId } from "../../../lib/current-fiscal-year";
import { bsDateToAdDateString, bsYearToAdYear } from "../../../lib/nepali-date";
import {
  parseDateOnly as parseDateOnlyOrNull,
  toDateOnlyString,
} from "../../attendance/reconciliation";
import {
  BulkFieldError,
  buildNameLookup,
  checkMaxLength,
  countWithinFile,
  normalizeLookupKey,
  summarizeBulkRows,
} from "../../../lib/bulk-upload-shared";

export type ServiceError = {
  message: string;
  statusCode: number;
  details?: unknown;
};

export const createServiceError = (
  message: string,
  statusCode = 500,
  details?: unknown
): ServiceError => ({
  message,
  statusCode,
  details,
});

const DEFAULT_LIBRARY_SETTINGS = {
  library: {
    name: "School Library",
    code: "LIB001",
    address: "School Address",
    phone: "+977-1-1234567",
    email: "library@school.edu.np",
    website: "https://school.edu.np",
  },
  borrowing: {
    maxBooksPerUser: 5,
    defaultLoanPeriodDays: 14,
    maxRenewalTimes: 2,
    reservationExpiryDays: 3,
  },
  fines: {
    enableFines: true,
    finePerDayRate: 10,
    maxFineAmount: 1000,
    gracePeriodDays: 0,
  },
  notifications: {
    enableEmailNotifications: true,
    enableSMSNotifications: false,
    dueDateReminderDays: 2,
    overdueReminderIntervalDays: 3,
  },
  system: {
    enableBarcodePrinting: true,
    defaultBookCondition: "good",
    defaultBookLocation: "Main Library",
    autoCalculateFines: true,
  },
};

type BookWithRelations = Prisma.LibraryBookGetPayload<{
  include: {
    category: true;
    copies: true;
  };
}>;

type TransactionRecord = Prisma.LibraryTransactionGetPayload<Record<string, never>>;
type UserRecord = Prisma.UserGetPayload<{
  select: {
    id: true;
    fullname: true;
    email: true;
    phone: true;
    role: true;
    address: true;
    isActive: true;
    createdAt: true;
  };
}>;

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null && !Array.isArray(value);
};

const asString = (value: unknown): string | undefined => {
  return typeof value === "string" ? value : undefined;
};

const toJsonObject = (value: Prisma.JsonValue): Record<string, unknown> => {
  if (!isRecord(value)) {
    return {};
  }

  return value;
};

const slugify = (name: string) => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
};

const mapCategory = (category: { id: string; name: string; slug: string; description: string | null; isActive: boolean; createdAt: Date; updatedAt: Date; }) => ({
  _id: category.id,
  name: category.name,
  slug: category.slug,
  description: category.description ?? undefined,
  isActive: category.isActive,
  createdAt: category.createdAt,
  updatedAt: category.updatedAt,
});

const mapBookCopy = (copy: {
  barcode: string;
  status: LibraryBookCopyStatus;
  condition: string | null;
  location: string | null;
  shelfLocation: string | null;
  notes: string | null;
  addedAt: Date;
}) => ({
  barcode: copy.barcode,
  status: copy.status,
  condition: copy.condition ?? undefined,
  location: copy.location ?? copy.shelfLocation ?? undefined,
  shelfLocation: copy.shelfLocation ?? copy.location ?? undefined,
  notes: copy.notes ?? undefined,
  // A calendar day, sent as "YYYY-MM-DD" rather than an ISO instant. This is
  // the read half of the contract documented on LibraryBookCopy.addedAt in
  // prisma/schema.prisma; the frontend must not turn it back into a Date.
  addedAt: toDateOnlyString(copy.addedAt),
});

/** Today's calendar day at UTC midnight — the default when no acquisition date
 *  is supplied. Matches the frontend's `new Date().toISOString().split("T")[0]`
 *  prefill so the two can never disagree. */
const utcTodayDate = (): Date =>
  new Date(`${toDateOnlyString(new Date())}T00:00:00.000Z`);

/**
 * Whether a "YYYY-MM-DD" string names a day that actually exists.
 *
 * `parseDateOnly` regex-matches and constructs, so JS's lenient ISO parsing
 * rolls overflow forward: "2026-02-31" comes back as 2026-03-03 and "0000-01-01"
 * as year zero. Re-check the parsed components against the input so an impossible
 * calendar day is rejected rather than silently stored as a different day. This
 * lives here rather than in the shared `parseDateOnly` because attendance already
 * depends on that helper's current, more permissive behaviour.
 */
const isRealAdDay = (value: string): boolean => {
  const parsed = parseDateOnlyOrNull(value);
  if (!parsed) return false;
  const [year, month, day] = value.split("-").map(Number);
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() + 1 === month &&
    parsed.getUTCDate() === day
  );
};

/**
 * Normalizes a copy's acquisition date to a UTC-midnight instant.
 *
 * This is the single write path for LibraryBookCopy.addedAt. The column is a
 * `timestamp` rather than a `@db.Date` (kept that way to avoid a migration), so
 * the stored value only round-trips to the same calendar day if every write
 * lands on UTC midnight — which is exactly what `parseDateOnly` guarantees for
 * a "YYYY-MM-DD" input.
 *
 * A missing value means "not supplied" and becomes today, which is what the form
 * prefill and the bulk template's blank cell both intend. A value that is present
 * but impossible — "2026-02-31", "garbage" — is rejected outright: defaulting it
 * to today would hide a typo as a plausible-looking acquisition date, and a caller
 * hitting that has to be either a bug or a hand-rolled API call, since the form and
 * the spreadsheet both only ever emit real days.
 *
 * The wire format is a day string rather than a `Date` for the same reason
 * `z.coerce.date()` was dropped from the DTO: coercing would hand back a
 * UTC-midnight instant and quietly reintroduce a time component.
 */
const resolveAcquiredAt = (value?: string | null): Date => {
  if (!value) return utcTodayDate();
  if (!isRealAdDay(value)) {
    throw createServiceError(
      "Acquisition Date must be a real calendar date in YYYY-MM-DD format",
      400,
    );
  }
  return parseDateOnlyOrNull(value) as Date;
};

const mapBook = (book: BookWithRelations) => ({
  _id: book.id,
  title: book.title,
  author: book.author,
  isbn: book.isbn ?? undefined,
  category: {
    _id: book.category.id,
    name: book.category.name,
  },
  description: book.description ?? undefined,
  publisher: book.publisher ?? undefined,
  publishedYear: book.publishedYear ?? undefined,
  totalPages: book.totalPages ?? undefined,
  language: book.language ?? undefined,
  coverImage: book.coverImage ?? undefined,
  copies: book.copies.map(mapBookCopy),
  totalCopies: book.totalCopies,
  availableCopies: book.availableCopies,
  createdAt: book.createdAt,
  updatedAt: book.updatedAt,
});

// GL codes used by library postings — must match general-ledger seed.
const GL_CODE_STUDENT_RECEIVABLE = "1131";
const GL_CODE_LIBRARY_FINES_INCOME = "4190";
const GL_CODE_LIBRARY_FEES_INCOME = "4160";

class LibraryService {
  private async readFineSettings() {
    const settings = await this.getOrCreateSettings();
    const fines = toJsonObject(settings.fines) as Record<string, unknown>;
    const finePerDayRate = typeof fines.finePerDayRate === "number" ? fines.finePerDayRate : 10;
    const maxFineAmount = typeof fines.maxFineAmount === "number" ? fines.maxFineAmount : 0;
    const gracePeriodDays = typeof fines.gracePeriodDays === "number" ? fines.gracePeriodDays : 0;
    const enableFines = fines.enableFines !== false;
    return { finePerDayRate, maxFineAmount, gracePeriodDays, enableFines };
  }

  /**
   * Adds a library charge (overdue fine + replacement) to the student's active
   * accounting admission ledger and posts a balanced GL JV. Silent no-op when
   * the student has no active admission or the GL chart isn't seeded — the
   * library transaction still records the fineAmount so the data isn't lost.
   *
   * Returns { ledgerEntryIds, totalCharged }.
   */
  private async postLibraryChargeToStudentLedger(
    tx: any,
    params: {
      studentUserId: string;
      transactionId: string;
      copyBarcode: string;
      bookTitle: string;
      overdueFine: number;
      replacementCost: number;
      outcome: "returned" | "damaged" | "lost";
      actorId: string;
      now: Date;
    }
  ): Promise<{ ledgerEntryIds: string[]; totalCharged: number } | null> {
    const { studentUserId, overdueFine, replacementCost, bookTitle, copyBarcode } = params;
    const total = (overdueFine || 0) + (replacementCost || 0);
    if (total <= 0) return null;

    const admission = await (tx as any).accountingAdmission.findFirst({
      where: { studentUserId, status: "active" },
      orderBy: [{ admissionDate: "desc" }, { createdAt: "desc" }],
    });
    if (!admission) return null;

    const fiscalYearId = await resolveCurrentFiscalYearId(tx);
    const ledgerEntryIds: string[] = [];
    let runningBalance = admission.currentBalance;

    const lines: Array<{ amount: number; description: string; glCode: string }> = [];
    if (overdueFine > 0) {
      lines.push({
        amount: overdueFine,
        description: `Library overdue fine — "${bookTitle}" (${copyBarcode})`,
        glCode: GL_CODE_LIBRARY_FINES_INCOME,
      });
    }
    if (replacementCost > 0) {
      const label =
        params.outcome === "lost"
          ? `Lost book replacement — "${bookTitle}" (${copyBarcode})`
          : `Damaged book replacement — "${bookTitle}" (${copyBarcode})`;
      lines.push({
        amount: replacementCost,
        description: label,
        glCode: GL_CODE_LIBRARY_FEES_INCOME,
      });
    }

    for (const line of lines) {
      runningBalance = Math.round((runningBalance + line.amount) * 100) / 100;
      const entry = await (tx as any).accountingLedgerEntry.create({
        data: {
          admissionId: admission.id,
          studentUserId,
          classId: admission.classId,
          sectionId: admission.sectionId || null,
          batchId: admission.batchId || null,
          academicYear: admission.academicYear,
          entryType: "charge",
          headKey: "other",
          description: line.description,
          amount: line.amount,
          runningBalance,
          entryDate: params.now,
          metadata: {
            source: "library",
            libraryTransactionId: params.transactionId,
            copyBarcode,
            outcome: params.outcome,
          },
          createdBy: params.actorId,
          fiscalYearId,
        },
      });
      ledgerEntryIds.push(entry.id);
    }

    await (tx as any).accountingAdmission.update({
      where: { id: admission.id },
      data: {
        totalCharges: Math.round((admission.totalCharges + total) * 100) / 100,
        currentBalance: runningBalance,
        updatedBy: params.actorId,
      },
    });

    // GL posting: DR Student Receivable / CR Library Fines + Library Fees as applicable.
    const arAccount = await (tx as any).account.findFirst({
      where: { code: GL_CODE_STUDENT_RECEIVABLE, isActive: true },
      select: { id: true, name: true },
    });
    if (!arAccount) {
      return { ledgerEntryIds, totalCharged: total };
    }

    // Group credits by GL code so we emit one credit line per income head.
    const creditMap = new Map<string, { amount: number; name: string; accountId: string }>();
    for (const line of lines) {
      const incomeAcc = await (tx as any).account.findFirst({
        where: { code: line.glCode, isActive: true },
        select: { id: true, name: true },
      });
      if (!incomeAcc) continue;
      const existing = creditMap.get(line.glCode);
      if (existing) {
        existing.amount = Math.round((existing.amount + line.amount) * 100) / 100;
      } else {
        creditMap.set(line.glCode, {
          amount: line.amount,
          name: incomeAcc.name,
          accountId: incomeAcc.id,
        });
      }
    }

    if (creditMap.size === 0) {
      return { ledgerEntryIds, totalCharged: total };
    }

    const voucherNumber = await nextVoucherNumber(tx, getCurrentSchoolId(), "JV");

    const studentRow = await (tx as any).user.findUnique({
      where: { id: studentUserId },
      select: { fullname: true },
    });
    const studentName = studentRow?.fullname || "Student";

    const jvLines: any[] = [
      {
        accountId: arAccount.id,
        debit: total,
        credit: 0,
        description: `Library charge — ${copyBarcode}`,
        partyType: "STUDENT",
        partyId: studentUserId,
        partyLabel: studentName,
      },
    ];
    for (const credit of creditMap.values()) {
      jvLines.push({
        accountId: credit.accountId,
        debit: 0,
        credit: credit.amount,
        description: credit.name,
      });
    }

    await (tx as any).journalEntry.create({
      data: {
        voucherNumber,
        voucherType: "JV",
        date: params.now,
        memo: `Library charge — ${studentName}`,
        narration: `Library fine/replacement billed to ${studentName} for "${bookTitle}" (${copyBarcode})`,
        reference: copyBarcode,
        sourceType: "library_charge",
        sourceId: params.transactionId,
        isPosted: true,
        createdById: params.actorId,
        fiscalYearId,
        lines: { create: jvLines },
      },
    });

    return { ledgerEntryIds, totalCharged: total };
  }

  private async buildUniqueSlug(name: string) {
    const baseSlug = slugify(name) || "category";
    let candidate = baseSlug;
    let counter = 2;

    while (
      await libraryCategoryRepo.findFirst({
        where: {
          slug: {
            equals: candidate,
            mode: "insensitive",
          },
        },
      })
    ) {
      candidate = `${baseSlug}-${counter}`;
      counter += 1;
    }

    return candidate;
  }

  private async getBookByIdOrThrow(bookId: string) {
    const book = await libraryBookRepo.findUnique({
      where: { id: bookId },
      include: {
        category: true,
        copies: {
          orderBy: {
            addedAt: "asc",
          },
        },
      },
    });

    if (!book) {
      throw createServiceError("Book not found", 404);
    }

    return book;
  }

  // `tx` is typed as `any` here because the tenant-scoping client extension
  // gives the $transaction callback client a different nominal type than
  // Prisma.TransactionClient — see general-ledger.repo.ts for the same issue.
  private async recalculateBookCounts(bookId: string, tx: any) {
    const [totalCopies, availableCopies] = await Promise.all([
      tx.libraryBookCopy.count({
        where: { bookId },
      }),
      tx.libraryBookCopy.count({
        where: {
          bookId,
          status: LibraryBookCopyStatus.available,
        },
      }),
    ]);

    await tx.libraryBook.update({
      where: { id: bookId },
      data: {
        totalCopies,
        availableCopies,
      },
    });
  }

  private async ensureCategoryExists(categoryId: string) {
    const category = await libraryCategoryRepo.findUnique({
      where: { id: categoryId },
    });

    if (!category) {
      throw createServiceError("Category not found", 404);
    }
  }

  private async assertUniqueIsbn(isbn: string | undefined, excludeBookId?: string) {
    const normalizedIsbn = isbn?.trim();
    if (!normalizedIsbn) {
      return;
    }

    const existing = await libraryBookRepo.findFirst({
      where: {
        isbn: normalizedIsbn,
        ...(excludeBookId
          ? {
              NOT: {
                id: excludeBookId,
              },
            }
          : {}),
      },
    });

    if (existing) {
      throw createServiceError("Book with this ISBN already exists", 409);
    }
  }

  private async assertUniqueBarcodes(barcodes: string[], excludeBookId?: string) {
    const normalized = barcodes.map((barcode) => barcode.trim()).filter(Boolean);

    if (normalized.length === 0) {
      return;
    }

    const localDuplicate = new Set<string>();
    for (const barcode of normalized) {
      if (localDuplicate.has(barcode)) {
        throw createServiceError(`Duplicate barcode provided: ${barcode}`, 400);
      }
      localDuplicate.add(barcode);
    }

    const existing = await libraryBookCopyRepo.findMany({
      where: {
        barcode: {
          in: normalized,
        },
        ...(excludeBookId
          ? {
              NOT: {
                bookId: excludeBookId,
              },
            }
          : {}),
      },
      select: {
        barcode: true,
      },
    });

    if (existing.length > 0) {
      throw createServiceError(
        `Barcode already exists: ${existing.map((item) => item.barcode).join(", ")}`,
        409
      );
    }
  }

  private async getUsersMap(userIds: string[]) {
    if (userIds.length === 0) {
      return new Map<string, UserRecord>();
    }

    const users = await libraryUserRepo.findMany({
      where: {
        id: {
          in: userIds,
        },
      },
      select: {
        id: true,
        fullname: true,
        email: true,
        phone: true,
        role: true,
        address: true,
        isActive: true,
        createdAt: true,
      },
    });

    return new Map(users.map((user) => [user.id, user]));
  }

  private async getBooksMap(bookIds: string[]) {
    if (bookIds.length === 0) {
      return new Map<string, BookWithRelations>();
    }

    const books = await libraryBookRepo.findMany({
      where: {
        id: {
          in: bookIds,
        },
      },
      include: {
        category: true,
        copies: true,
      },
    });

    return new Map(books.map((book) => [book.id, book]));
  }

  private mapTransaction(
    transaction: TransactionRecord,
    usersMap: Map<string, UserRecord>,
    booksMap: Map<string, BookWithRelations>
  ) {
    const user = usersMap.get(transaction.userId);
    const issuedBy = usersMap.get(transaction.issuedBy);
    const receivedBy = transaction.receivedBy
      ? usersMap.get(transaction.receivedBy)
      : undefined;
    const book = booksMap.get(transaction.bookId);

    const mappedBook = book
      ? {
          _id: book.id,
          title: book.title,
          author: book.author,
          isbn: book.isbn ?? undefined,
          coverImage: book.coverImage ?? undefined,
          category: {
            name: book.category.name,
          },
        }
      : transaction.bookId;

    return {
      _id: transaction.id,
      user: user
        ? {
            _id: user.id,
            fullname: user.fullname,
            email: user.email ?? "",
            phone: user.phone,
            role: user.role,
          }
        : transaction.userId,
      book: mappedBook,
      copyBarcode: transaction.copyBarcode,
      issueDate: transaction.issueDate,
      dueDate: transaction.dueDate,
      returnDate: transaction.returnDate ?? undefined,
      issuedBy: issuedBy
        ? {
            _id: issuedBy.id,
            fullname: issuedBy.fullname,
          }
        : transaction.issuedBy,
      receivedBy: receivedBy
        ? {
            _id: receivedBy.id,
            fullname: receivedBy.fullname,
          }
        : transaction.receivedBy ?? undefined,
      status: transaction.status,
      fineAmount: transaction.fineAmount,
      isFinePaid: transaction.isFinePaid,
      finePaidDate: transaction.finePaidDate ?? undefined,
      remarks: transaction.remarks ?? undefined,
      issuerNotes: transaction.issuerNotes ?? undefined,
      returnNotes: transaction.returnNotes ?? undefined,
      createdAt: transaction.createdAt,
      updatedAt: transaction.updatedAt,
    };
  }

  private async mapTransactions(records: TransactionRecord[]) {
    const userIds = Array.from(
      new Set(
        records
          .flatMap((record) => [record.userId, record.issuedBy, record.receivedBy])
          .filter((value): value is string => Boolean(value))
      )
    );
    const bookIds = Array.from(new Set(records.map((record) => record.bookId)));

    const [usersMap, booksMap] = await Promise.all([
      this.getUsersMap(userIds),
      this.getBooksMap(bookIds),
    ]);

    return records.map((record) => this.mapTransaction(record, usersMap, booksMap));
  }

  private normalizeSettings(settings: {
    id: string;
    library: Prisma.JsonValue;
    borrowing: Prisma.JsonValue;
    fines: Prisma.JsonValue;
    notifications: Prisma.JsonValue;
    system: Prisma.JsonValue;
    createdAt: Date;
    updatedAt: Date;
  }) {
    const library = {
      ...DEFAULT_LIBRARY_SETTINGS.library,
      ...toJsonObject(settings.library),
    };
    const borrowing = {
      ...DEFAULT_LIBRARY_SETTINGS.borrowing,
      ...toJsonObject(settings.borrowing),
    };
    const fines = {
      ...DEFAULT_LIBRARY_SETTINGS.fines,
      ...toJsonObject(settings.fines),
    };
    const notifications = {
      ...DEFAULT_LIBRARY_SETTINGS.notifications,
      ...toJsonObject(settings.notifications),
    };
    const system = {
      ...DEFAULT_LIBRARY_SETTINGS.system,
      ...toJsonObject(settings.system),
    };

    return {
      _id: settings.id,
      library,
      borrowing,
      fines,
      notifications,
      system,
      createdAt: settings.createdAt,
      updatedAt: settings.updatedAt,
    };
  }

  private async getOrCreateSettings() {
    let settings = await librarySettingsRepo.findFirst({
      orderBy: {
        createdAt: "asc",
      },
    });

    if (!settings) {
      settings = await librarySettingsRepo.create({
        data: {
          schoolId: getCurrentSchoolId(),
          library: DEFAULT_LIBRARY_SETTINGS.library,
          borrowing: DEFAULT_LIBRARY_SETTINGS.borrowing,
          fines: DEFAULT_LIBRARY_SETTINGS.fines,
          notifications: DEFAULT_LIBRARY_SETTINGS.notifications,
          system: DEFAULT_LIBRARY_SETTINGS.system,
        },
      });
    }

    return settings;
  }

  async generateBarcodes(quantity: number) {
    const year = new Date().getFullYear();
    const prefix = `LIB-${year}-`;

    // NOTE: barcodes must be compared NUMERICALLY by their trailing digits.
    // A previous implementation used `orderBy: { barcode: "desc" }` (string
    // sort), where "LIB-YYYY-999" > "LIB-YYYY-1000", so once 999 copies
    // existed the generator got stuck re-issuing 1000.. and every create
    // failed with "Barcode already exists".
    const existing = await libraryBookCopyRepo.findMany({
      where: {
        barcode: {
          startsWith: prefix,
        },
      },
      select: {
        barcode: true,
      },
    });

    let maxNumber = 0;
    const usedNumbers = new Set<number>();
    for (const row of existing) {
      const match = row.barcode.match(/(\d+)$/);
      if (!match) continue;
      const num = Number.parseInt(match[1], 10);
      if (Number.isSafeInteger(num) && num > 0) {
        usedNumbers.add(num);
        if (num > maxNumber) maxNumber = num;
      }
    }

    const barcodes: string[] = [];
    let candidate = maxNumber + 1;
    if (candidate < 1) candidate = 1;
    while (barcodes.length < quantity) {
      if (!usedNumbers.has(candidate)) {
        const number = String(candidate).padStart(3, "0");
        barcodes.push(`${prefix}${number}`);
        usedNumbers.add(candidate);
      }
      candidate += 1;
    }

    return barcodes;
  }

  async handleBarcodeAction(payload: BarcodeActionDto) {
    if (payload.action === "generate") {
      if (!payload.quantity || payload.quantity < 1 || payload.quantity > 100) {
        throw createServiceError("Quantity must be between 1 and 100", 400);
      }

      return {
        barcodes: await this.generateBarcodes(payload.quantity),
      };
    }

    if (payload.action === "generateSingle") {
      const [barcode] = await this.generateBarcodes(1);
      return { barcode };
    }

    if (!payload.barcode) {
      throw createServiceError("Barcode is required", 400);
    }

    const exists = await libraryBookCopyRepo.findFirst({
      where: {
        barcode: payload.barcode,
      },
      select: {
        barcode: true,
      },
    });

    return {
      exists: Boolean(exists),
    };
  }

  async listBooks(query: ListBooksQueryDto) {
    const where: Prisma.LibraryBookWhereInput = {};

    if (query.search.trim()) {
      const search = query.search.trim();
      where.OR = [
        {
          title: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          author: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          isbn: {
            contains: search,
            mode: "insensitive",
          },
        },
      ];
    }

    if (query.category) {
      where.categoryId = query.category;
    }

    const skip = (query.page - 1) * query.limit;

    const [books, total] = await Promise.all([
      libraryBookRepo.findMany({
        where,
        include: {
          category: true,
          copies: {
            orderBy: {
              addedAt: "asc",
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        skip,
        take: query.limit,
      }),
      libraryBookRepo.count({ where }),
    ]);

    return {
      books: books.map(mapBook),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        pages: Math.ceil(total / query.limit),
      },
    };
  }

  async createBook(payload: CreateBookDto) {
    if (!payload.title || !payload.author || !payload.category) {
      throw createServiceError("Title, author, and category are required", 400);
    }

    await this.ensureCategoryExists(payload.category);
    await this.assertUniqueIsbn(payload.isbn);

    let copies = payload.copies;
    if (!copies || copies.length === 0) {
      const barcodes = await this.generateBarcodes(payload.quantity || 1);
      copies = barcodes.map((barcode) => ({
        barcode,
        status: "available",
        condition: "good",
        location: "Main Library",
      }));
    }

    await this.assertUniqueBarcodes(copies.map((copy) => copy.barcode));

    const schoolId = getCurrentSchoolId();
    const createCopies = copies.map((copy) => ({
      schoolId,
      barcode: copy.barcode.trim(),
      status: copy.status,
      condition: copy.condition,
      location: copy.location,
      shelfLocation: copy.shelfLocation,
      notes: copy.notes,
      addedAt: resolveAcquiredAt(copy.addedAt),
    }));

    const availableCopies = createCopies.filter(
      (copy) => copy.status === LibraryBookCopyStatus.available
    ).length;

    const created = await libraryBookRepo.create({
      data: {
        schoolId,
        title: payload.title,
        author: payload.author,
        isbn: payload.isbn?.trim() || null,
        categoryId: payload.category,
        description: payload.description,
        publisher: payload.publisher,
        publishedYear: payload.publishedYear,
        totalPages: payload.totalPages,
        language: payload.language,
        coverImage: payload.coverImage,
        totalCopies: createCopies.length,
        availableCopies,
        copies: {
          create: createCopies,
        },
      },
      include: {
        category: true,
        copies: true,
      },
    });

    return mapBook(created);
  }

  async getBookById(bookId: string) {
    const book = await this.getBookByIdOrThrow(bookId);
    return mapBook(book);
  }

  async updateBook(bookId: string, payload: UpdateBookDto) {
    if (!payload.title || !payload.author || !payload.category) {
      throw createServiceError("Title, author, and category are required", 400);
    }

    await this.getBookByIdOrThrow(bookId);
    await this.ensureCategoryExists(payload.category);
    await this.assertUniqueIsbn(payload.isbn, bookId);

    const incomingCopies = payload.copies;

    if (incomingCopies) {
      await this.assertUniqueBarcodes(
        incomingCopies.map((copy) => copy.barcode),
        bookId
      );
    }

    await libraryPrisma.$transaction(async (tx) => {
      if (incomingCopies) {
        await tx.libraryBookCopy.deleteMany({
          where: {
            bookId,
          },
        });

        if (incomingCopies.length > 0) {
          await tx.libraryBookCopy.createMany({
            data: incomingCopies.map((copy) => ({
              schoolId: getCurrentSchoolId(),
              bookId,
              barcode: copy.barcode.trim(),
              status: copy.status,
              condition: copy.condition,
              location: copy.location,
              shelfLocation: copy.shelfLocation,
              notes: copy.notes,
              // deleteMany + createMany above means an unrecognised field is
              // silently reset for every copy, so `addedAt` has to be read off
              // the incoming payload here — it defaults to today, never to the
              // moment the edit was submitted.
              addedAt: resolveAcquiredAt(copy.addedAt),
            })),
          });
        }
      }

      await tx.libraryBook.update({
        where: { id: bookId },
        data: {
          title: payload.title,
          author: payload.author,
          isbn: payload.isbn?.trim() || null,
          categoryId: payload.category,
          description: payload.description,
          publisher: payload.publisher,
          publishedYear: payload.publishedYear,
          totalPages: payload.totalPages,
          language: payload.language,
          coverImage: payload.coverImage,
        },
      });

      await this.recalculateBookCounts(bookId, tx);
    });

    const updated = await this.getBookByIdOrThrow(bookId);
    return mapBook(updated);
  }

  async deleteBook(bookId: string) {
    const book = await this.getBookByIdOrThrow(bookId);
    const issuedCopies = book.copies.filter(
      (copy) => copy.status === LibraryBookCopyStatus.issued
    );

    if (issuedCopies.length > 0) {
      throw createServiceError(
        `Cannot delete book. ${issuedCopies.length} copies are currently issued.`,
        400
      );
    }

    await libraryBookRepo.delete({
      where: {
        id: bookId,
      },
    });

    return null;
  }

  async getBookByBarcode(barcode: string) {
    const copy = await libraryPrisma.libraryBookCopy.findFirst({
      where: { barcode },
      include: {
        book: {
          include: {
            category: true,
          },
        },
      },
    });

    if (!copy) {
      throw createServiceError("Book not found for this barcode", 404);
    }

    if (!copy.book) {
      throw createServiceError("Book copy not found", 404);
    }

    return {
      book: {
        _id: copy.book.id,
        title: copy.book.title,
        author: copy.book.author,
        isbn: copy.book.isbn ?? undefined,
        coverImage: copy.book.coverImage ?? undefined,
        category: {
          _id: copy.book.category.id,
          name: copy.book.category.name,
        },
      },
      copy: {
        barcode: copy.barcode,
        status: copy.status,
        shelfLocation: copy.shelfLocation ?? copy.location ?? undefined,
      },
    };
  }

  async listCategories(activeOnly: boolean) {
    const categories = await libraryCategoryRepo.findMany({
      where: activeOnly ? { isActive: true } : undefined,
      orderBy: {
        name: "asc",
      },
    });

    return categories.map(mapCategory);
  }

  async createCategory(payload: CreateCategoryDto) {
    const name = payload.name.trim();
    if (!name) {
      throw createServiceError("Category name is required", 400);
    }

    const existing = await libraryCategoryRepo.findFirst({
      where: {
        name: {
          equals: name,
          mode: "insensitive",
        },
      },
    });

    if (existing) {
      throw createServiceError("Category with this name already exists", 409);
    }

    const slug = await this.buildUniqueSlug(name);

    const category = await libraryCategoryRepo.create({
      data: {
        schoolId: getCurrentSchoolId(),
        name,
        slug,
        description: payload.description,
      },
    });

    return mapCategory(category);
  }

  async getStats() {
    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const [
      totalBooks,
      availableBooks,
      booksIssued,
      overdueBooks,
      totalFines,
      todayTransactions,
      activeUsers,
    ] = await Promise.all([
      libraryBookCopyRepo.count(),
      libraryBookCopyRepo.count({
        where: {
          status: LibraryBookCopyStatus.available,
        },
      }),
      libraryTransactionRepo.count({
        where: {
          status: LibraryTransactionStatus.issued,
        },
      }),
      libraryTransactionRepo.count({
        where: {
          status: LibraryTransactionStatus.overdue,
        },
      }),
      libraryTransactionRepo.aggregate({
        where: {
          isFinePaid: false,
          fineAmount: {
            gt: 0,
          },
        },
        _sum: {
          fineAmount: true,
        },
      }),
      libraryTransactionRepo.count({
        where: {
          createdAt: {
            gte: startOfDay,
            lt: endOfDay,
          },
        },
      }),
      libraryTransactionRepo.findMany({
        distinct: ["userId"],
        select: {
          userId: true,
        },
      }),
    ]);

    return {
      totalBooks,
      booksIssued,
      overdueBooks,
      totalFines: totalFines._sum.fineAmount ?? 0,
      activeUsers: activeUsers.length,
      todayTransactions,
      availableBooks,
    };
  }

  async listUsers(query: ListUsersQueryDto) {
    const roster = await studentRecordsService.listStudentRecords({ search: query.search.trim() || undefined, page: query.page, limit: query.limit, sortBy: "classRoll" });
    const users = roster.items;
    const total = roster.pagination.total;

    const userIds = users.map((user) => user.id);
    const [activeCounts, fineSums] = await Promise.all([
      userIds.length > 0
        ? libraryTransactionRepo.groupBy({
            by: ["userId"],
            where: {
              userId: {
                in: userIds,
              },
              status: {
                in: [
                  LibraryTransactionStatus.issued,
                  LibraryTransactionStatus.overdue,
                ],
              },
            },
            _count: {
              _all: true,
            },
          })
        : Promise.resolve([]),
      userIds.length > 0
        ? libraryTransactionRepo.groupBy({
            by: ["userId"],
            where: {
              userId: {
                in: userIds,
              },
              isFinePaid: false,
              fineAmount: {
                gt: 0,
              },
            },
            _sum: {
              fineAmount: true,
            },
          })
        : Promise.resolve([]),
    ]);

    const activeMap = new Map(
      activeCounts.map((item) => [item.userId, item._count._all])
    );
    const fineMap = new Map(
      fineSums.map((item) => [item.userId, item._sum.fineAmount ?? 0])
    );

    return {
      users: users.map((user) => ({
        _id: user.id,
        fullname: user.fullname,
        email: user.email ?? undefined,
        phone: user.phone,
        rollNumber: user.profile?.rollNumber,
        academicYear: user.profile?.academicYear,
        currentClass: user.profile?.class ? { ...user.profile.class, _id: user.profile.class.id } : null,
        currentSection: user.profile?.section ? { ...user.profile.section, _id: user.profile.section.id } : null,
        activeBooks: activeMap.get(user.id) ?? 0,
        unpaidFines: fineMap.get(user.id) ?? 0,
      })),
      total,
      page: query.page,
      limit: query.limit,
    };
  }

  async searchUsers(query: string) {
    const normalized = query.trim();
    if (normalized.length < 2) {
      return [];
    }

    const staff = await libraryUserRepo.findMany({
      where: {
        role: { not: "student" },
        OR: [
          {
            fullname: {
              contains: normalized,
              mode: "insensitive",
            },
          },
          {
            email: {
              contains: normalized,
              mode: "insensitive",
            },
          },
          {
            phone: {
              contains: normalized,
              mode: "insensitive",
            },
          },
        ],
      },
      select: {
        id: true,
        fullname: true,
        email: true,
        phone: true,
        role: true,
        address: true,
        isActive: true,
        createdAt: true,
      },
      take: 10,
      orderBy: {
        fullname: "asc",
      },
    });

    const roster = await studentRecordsService.listStudentRecords({ search: normalized, sortBy: "classRoll", limit: 10 });
    const users = [...roster.items.map(s => ({ ...s, role: "student" })), ...staff];

    const userIds = users.map((user) => user.id);

    const [activeCounts, fineSums] = await Promise.all([
      userIds.length > 0
        ? libraryTransactionRepo.groupBy({
            by: ["userId"],
            where: {
              userId: {
                in: userIds,
              },
              status: {
                in: [
                  LibraryTransactionStatus.issued,
                  LibraryTransactionStatus.overdue,
                ],
              },
            },
            _count: {
              _all: true,
            },
          })
        : Promise.resolve([]),
      userIds.length > 0
        ? libraryTransactionRepo.groupBy({
            by: ["userId"],
            where: {
              userId: {
                in: userIds,
              },
              isFinePaid: false,
              fineAmount: {
                gt: 0,
              },
            },
            _sum: {
              fineAmount: true,
            },
          })
        : Promise.resolve([]),
    ]);

    const activeMap = new Map(
      activeCounts.map((item) => [item.userId, item._count._all])
    );
    const fineMap = new Map(
      fineSums.map((item) => [item.userId, item._sum.fineAmount ?? 0])
    );

    return users.map((user) => ({
      _id: user.id,
      fullname: user.fullname,
      email: user.email ?? "",
      phone: user.phone,
      role: user.role,
      address: user.address ?? undefined,
      activeBooks: activeMap.get(user.id) ?? 0,
      totalFines: fineMap.get(user.id) ?? 0,
      isActive: user.isActive,
      membershipDate: user.createdAt,
    }));
  }

  async getUserActiveBooks(userId: string) {
    const user = await libraryUserRepo.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!user) {
      throw createServiceError("User not found", 404);
    }

    const [transactions, fineAggregate] = await Promise.all([
      libraryTransactionRepo.findMany({
        where: {
          userId,
          status: {
            in: [
              LibraryTransactionStatus.issued,
              LibraryTransactionStatus.overdue,
            ],
          },
        },
        orderBy: {
          issueDate: "desc",
        },
      }),
      libraryTransactionRepo.aggregate({
        where: {
          userId,
          isFinePaid: false,
          fineAmount: {
            gt: 0,
          },
        },
        _sum: {
          fineAmount: true,
        },
      }),
    ]);

    const mappedTransactions = await this.mapTransactions(transactions);

    return {
      activeBooks: transactions.length,
      totalFines: fineAggregate._sum.fineAmount ?? 0,
      transactions: mappedTransactions,
    };
  }

  async getUserHistory(userId: string, query: UserHistoryQueryDto) {
    const user = await libraryUserRepo.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!user) {
      throw createServiceError("User not found", 404);
    }

    const where: Prisma.LibraryTransactionWhereInput = {
      userId,
    };

    if (query.status) {
      where.status = query.status;
    }

    const skip = (query.page - 1) * query.limit;

    const [transactions, total] = await Promise.all([
      libraryTransactionRepo.findMany({
        where,
        orderBy: {
          issueDate: "desc",
        },
        skip,
        take: query.limit,
      }),
      libraryTransactionRepo.count({ where }),
    ]);

    return {
      transactions: await this.mapTransactions(transactions),
      total,
      page: query.page,
      limit: query.limit,
    };
  }

  async listTransactions(query: ListTransactionsQueryDto) {
    const where: Prisma.LibraryTransactionWhereInput = {};

    if (query.status) {
      where.status = query.status;
    }

    if (query.userId) {
      where.userId = query.userId;
    }

    const skip = (query.page - 1) * query.limit;

    const [transactions, total] = await Promise.all([
      libraryTransactionRepo.findMany({
        where,
        orderBy: {
          createdAt: "desc",
        },
        skip,
        take: query.limit,
      }),
      libraryTransactionRepo.count({ where }),
    ]);

    let mapped = await this.mapTransactions(transactions);

    if (query.search?.trim()) {
      const search = query.search.trim().toLowerCase();
      mapped = mapped.filter((transaction) => {
        const userName =
          typeof transaction.user === "string"
            ? ""
            : transaction.user.fullname.toLowerCase();
        const bookTitle =
          typeof transaction.book === "string"
            ? ""
            : transaction.book.title.toLowerCase();
        const barcode = transaction.copyBarcode.toLowerCase();
        return (
          userName.includes(search) ||
          bookTitle.includes(search) ||
          barcode.includes(search)
        );
      });
    }

    return {
      transactions: mapped,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        pages: Math.ceil(total / query.limit),
      },
    };
  }

  async getTransactionById(transactionId: string) {
    const transaction = await libraryTransactionRepo.findUnique({
      where: {
        id: transactionId,
      },
    });

    if (!transaction) {
      throw createServiceError("Transaction not found", 404);
    }

    const [mapped] = await this.mapTransactions([transaction]);
    return mapped;
  }

  async getTransactionByBarcode(barcode: string) {
    const transaction = await libraryTransactionRepo.findFirst({
      where: {
        copyBarcode: barcode,
        status: {
          in: [
            LibraryTransactionStatus.issued,
            LibraryTransactionStatus.overdue,
          ],
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    if (!transaction) {
      throw createServiceError("No active transaction found for this barcode", 404);
    }

    const [mapped] = await this.mapTransactions([transaction]);
    return mapped;
  }

  async processTransactionAction(payload: TransactionActionDto, currentUserId: string) {
    if (payload.action === "issue") {
      return this.issueBook(payload, currentUserId);
    }

    return this.returnBook(payload, currentUserId);
  }

  private async issueBook(
    payload: Extract<TransactionActionDto, { action: "issue" }>,
    currentUserId: string
  ) {
    const user = await libraryUserRepo.findUnique({
      where: {
        id: payload.userId,
      },
      select: {
        id: true,
      },
    });

    if (!user) {
      throw createServiceError("User not found", 404);
    }

    const copy = await libraryBookCopyRepo.findFirst({
      where: {
        barcode: payload.barcode,
      },
    });

    if (!copy) {
      throw createServiceError("Book not found", 404);
    }

    if (copy.status !== LibraryBookCopyStatus.available) {
      throw createServiceError("Book copy is not available for issue", 400);
    }

    const existing = await libraryTransactionRepo.findFirst({
      where: {
        userId: payload.userId,
        bookId: copy.bookId,
        status: {
          in: [
            LibraryTransactionStatus.issued,
            LibraryTransactionStatus.overdue,
          ],
        },
      },
      select: {
        id: true,
      },
    });

    if (existing) {
      throw createServiceError("User already has a copy of this book", 400);
    }

    const transaction = await libraryPrisma.$transaction(async (tx) => {
      const createdTransaction = await tx.libraryTransaction.create({
        data: {
          schoolId: getCurrentSchoolId(),
          userId: payload.userId,
          bookId: copy.bookId,
          copyBarcode: copy.barcode,
          issuedBy: currentUserId,
          issueDate: new Date(),
          dueDate: payload.dueDate,
          status: LibraryTransactionStatus.issued,
          fineAmount: 0,
          isFinePaid: false,
          issuerNotes: payload.issuerNotes,
        },
      });

      await tx.libraryBookCopy.update({
        where: {
          id: copy.id,
        },
        data: {
          status: LibraryBookCopyStatus.issued,
        },
      });

      await this.recalculateBookCounts(copy.bookId, tx);

      return createdTransaction;
    });

    const [mapped] = await this.mapTransactions([transaction]);
    return mapped;
  }

  private async returnBook(
    payload: Extract<TransactionActionDto, { action: "return" }>,
    currentUserId: string
  ) {
    const transaction = await libraryTransactionRepo.findUnique({
      where: {
        id: payload.transactionId,
      },
    });

    if (!transaction) {
      throw createServiceError("Transaction not found", 404);
    }

    if (transaction.status === LibraryTransactionStatus.returned) {
      throw createServiceError("Book is already returned", 400);
    }

    const now = new Date();
    const outcome = payload.outcome ?? "returned";

    let dueDate: Date;
    if (transaction.dueDate instanceof Date) {
      dueDate = transaction.dueDate;
    } else {
      const coerced = new Date(transaction.dueDate as any);
      if (Number.isNaN(coerced.getTime())) {
        throw createServiceError("Transaction has invalid due date", 500);
      }
      dueDate = coerced;
    }

    const { finePerDayRate, maxFineAmount, gracePeriodDays, enableFines } =
      await this.readFineSettings();

    let overdueFine = 0;
    let daysOverdue = 0;
    if (now.getTime() > dueDate.getTime()) {
      const overdueMs = now.getTime() - dueDate.getTime();
      daysOverdue = Math.ceil(overdueMs / (1000 * 60 * 60 * 24));
      const billableDays = Math.max(0, daysOverdue - gracePeriodDays);
      if (enableFines && billableDays > 0) {
        overdueFine = billableDays * finePerDayRate;
        if (maxFineAmount > 0 && overdueFine > maxFineAmount) {
          overdueFine = maxFineAmount;
        }
      }
    }

    // Caller-provided fine override (admin can waive or adjust).
    if (typeof payload.fineAmount === "number" && payload.fineAmount >= 0) {
      overdueFine = payload.fineAmount;
    }

    const replacementCost = Math.max(0, payload.replacementCost ?? 0);
    if (outcome === "lost" && replacementCost <= 0) {
      throw createServiceError(
        "Replacement cost is required when the book is marked lost",
        400
      );
    }

    // Outcome → copy status + transaction status.
    let copyStatus: LibraryBookCopyStatus;
    let transactionStatus: LibraryTransactionStatus;
    if (outcome === "lost") {
      copyStatus = LibraryBookCopyStatus.lost;
      transactionStatus = LibraryTransactionStatus.lost;
    } else if (outcome === "damaged") {
      copyStatus = LibraryBookCopyStatus.damaged;
      transactionStatus = LibraryTransactionStatus.returned;
    } else {
      copyStatus = LibraryBookCopyStatus.available;
      transactionStatus = LibraryTransactionStatus.returned;
    }

    const bookRow = await libraryBookRepo.findUnique({
      where: { id: transaction.bookId },
      select: { title: true },
    });
    const bookTitle = bookRow?.title || "Library book";

    const result = await libraryPrisma.$transaction(async (tx) => {
      const nextTransaction = await tx.libraryTransaction.update({
        where: { id: payload.transactionId },
        data: {
          returnDate: now,
          receivedBy: currentUserId,
          status: transactionStatus,
          fineAmount: overdueFine + replacementCost,
          remarks: payload.returnNotes,
          returnNotes: payload.returnNotes,
        },
      });

      const copy = await tx.libraryBookCopy.findFirst({
        where: { barcode: nextTransaction.copyBarcode },
      });

      if (copy) {
        await tx.libraryBookCopy.update({
          where: { id: copy.id },
          data: {
            status: copyStatus,
            notes: payload.conditionNotes ?? copy.notes,
          },
        });

        await this.recalculateBookCounts(copy.bookId, tx);
      }

      const billed =
        payload.billToStudentLedger !== false && overdueFine + replacementCost > 0
          ? await this.postLibraryChargeToStudentLedger(tx, {
              studentUserId: transaction.userId,
              transactionId: nextTransaction.id,
              copyBarcode: nextTransaction.copyBarcode,
              bookTitle,
              overdueFine,
              replacementCost,
              outcome,
              actorId: currentUserId,
              now,
            })
          : null;

      return { transaction: nextTransaction, billed };
    });

    const [mapped] = await this.mapTransactions([result.transaction]);

    return {
      transaction: mapped,
      fineAmount: overdueFine + replacementCost,
      overdueFine,
      replacementCost,
      daysOverdue,
      outcome,
      billedToLedger: Boolean(result.billed && result.billed.ledgerEntryIds.length > 0),
    };
  }

  async payFine(transactionId: string, amount: number) {
    const transaction = await libraryTransactionRepo.findUnique({
      where: {
        id: transactionId,
      },
    });

    if (!transaction) {
      throw createServiceError("Transaction not found", 404);
    }

    if (transaction.fineAmount <= 0) {
      throw createServiceError("No fine is pending for this transaction", 400);
    }

    if (transaction.isFinePaid) {
      throw createServiceError("Fine is already paid", 400);
    }

    if (amount <= 0 || amount < transaction.fineAmount) {
      throw createServiceError(
        `Fine payment must be at least NPR ${transaction.fineAmount}`,
        400
      );
    }

    const updated = await libraryTransactionRepo.update({
      where: {
        id: transactionId,
      },
      data: {
        isFinePaid: true,
        finePaidDate: new Date(),
      },
    });

    const [mapped] = await this.mapTransactions([updated]);
    return mapped;
  }

  async getSettings() {
    const settings = await this.getOrCreateSettings();
    return this.normalizeSettings(settings);
  }

  async updateSettings(payload: UpdateSettingsDto) {
    const settings = await this.getOrCreateSettings();
    const current = this.normalizeSettings(settings);

    const nextSettings = {
      library: {
        ...current.library,
        ...(payload.library ?? {}),
      },
      borrowing: {
        ...current.borrowing,
        ...(payload.borrowing ?? {}),
      },
      fines: {
        ...current.fines,
        ...(payload.fines ?? {}),
      },
      notifications: {
        ...current.notifications,
        ...(payload.notifications ?? {}),
      },
      system: {
        ...current.system,
        ...(payload.system ?? {}),
      },
    };

    const updated = await librarySettingsRepo.update({
      where: {
        id: settings.id,
      },
      data: {
        library: nextSettings.library,
        borrowing: nextSettings.borrowing,
        fines: nextSettings.fines,
        notifications: nextSettings.notifications,
        system: nextSettings.system,
      },
    });

    return this.normalizeSettings(updated);
  }

  // ---------------------------------------------------------------------
  // Bulk import — one book (+ N physical copies) per row. See bulkBookRowSchema.
  // ---------------------------------------------------------------------

  private async validateBookRowsInternal(rows: BulkBookRow[]) {
    const isbns = rows.map((r) => r.isbn).filter((v): v is string => Boolean(v));
    const [categories, existingIsbnRows] = await Promise.all([
      libraryCategoryRepo.findMany({ where: { isActive: true } }),
      isbns.length > 0
        ? libraryBookRepo.findMany({ where: { isbn: { in: isbns } }, select: { isbn: true } })
        : Promise.resolve([]),
    ]);

    const categoryByName = buildNameLookup(categories, (c) => c.name);
    const existingIsbns = new Set(
      (existingIsbnRows as Array<{ isbn: string | null }>)
        .map((r) => r.isbn)
        .filter((v): v is string => Boolean(v)),
    );
    const isbnCounts = countWithinFile(rows, (r) => r.isbn);
    const missingCategoryNames = new Map<string, string>();

    const resultRows = rows.map((row) => {
      const errors: BulkFieldError[] = [];

      const title = row.title;
      if (!title || title.length < 1) errors.push({ field: "title", message: "Title is required" });
      checkMaxLength(errors, "title", "Title", title, 200);

      const author = row.author;
      if (!author) errors.push({ field: "author", message: "Author is required" });
      checkMaxLength(errors, "author", "Author", author, 150);

      const isbn = row.isbn;
      if (isbn) {
        if (existingIsbns.has(isbn)) errors.push({ field: "isbn", message: "A book with this ISBN already exists" });
        if ((isbnCounts.get(isbn.toLowerCase()) || 0) > 1) {
          errors.push({ field: "isbn", message: "ISBN is duplicated within this upload" });
        }
      }

      let categoryId: string | null = null;
      const categoryName = row.categoryName;
      if (!categoryName) {
        errors.push({ field: "categoryName", message: "Category is required" });
      } else {
        const match = categoryByName.get(normalizeLookupKey(categoryName));
        if (!match) {
          errors.push({
            field: "categoryName",
            message: `Category "${categoryName}" was not found`,
            code: "MISSING_CATEGORY",
          });
          missingCategoryNames.set(categoryName.trim().toLowerCase(), categoryName.trim());
        } else {
          categoryId = match.id;
        }
      }

      checkMaxLength(errors, "description", "Description", row.description, 2000);
      checkMaxLength(errors, "publisher", "Publisher", row.publisher, 150);
      checkMaxLength(errors, "language", "Language", row.language, 50);

      // The spreadsheet may give the publication year in either calendar via
      // the Published Year / Published Year (BS) columns. Both are resolved to
      // a single AD year here, so bulk-validate's preview and bulk-commit's
      // write agree and LibraryBook.publishedYear stays one AD Int column.
      const rawAdYear = row.publishedYear?.trim() ?? "";
      const rawBsYear = row.publishedYearBs?.trim() ?? "";
      const currentYear = new Date().getFullYear();

      let publishedYear: number | null = null;
      if (rawAdYear && rawBsYear) {
        errors.push({
          field: "publishedYearBs",
          message:
            "Fill only one of Published Year or Published Year (BS), not both",
        });
      } else if (rawBsYear) {
        const bsYear = Number(rawBsYear);
        const adYear = bsYearToAdYear(bsYear);
        if (adYear === null) {
          errors.push({
            field: "publishedYearBs",
            message: "Published Year (BS) must be a 4-digit BS year (2000-2090)",
          });
        } else if (adYear > currentYear + 1) {
          errors.push({
            field: "publishedYearBs",
            message: `Published Year (BS) ${rawBsYear} is in the future`,
          });
        } else {
          publishedYear = adYear;
        }
      } else if (rawAdYear) {
        const parsed = Number(rawAdYear);
        if (!Number.isInteger(parsed) || parsed < 1000 || parsed > currentYear + 1) {
          errors.push({ field: "publishedYear", message: "Published year is not a valid year" });
        } else {
          publishedYear = parsed;
        }
      }

      let quantity = 1;
      if (row.quantity) {
        const parsed = Number(row.quantity);
        if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
          errors.push({ field: "quantity", message: "Quantity must be a whole number between 1 and 100" });
        } else {
          quantity = parsed;
        }
      }

      // Acquisition date for every copy this row creates, offered in either
      // calendar. Same one-of-the-two rule as the publication year above: the BS
      // cell is converted to an AD day here, so the copy preview and the
      // committed write agree and copies stay a single AD calendar day. No
      // future-date check — a copy can legitimately be accessioned ahead of
      // arrival, and the single-book form doesn't restrict it either.
      const rawAcquisitionDate = row.acquisitionDate?.trim() ?? "";
      const rawAcquisitionDateBs = row.acquisitionDateBs?.trim() ?? "";
      let acquisitionDate: string | null = null;
      if (rawAcquisitionDate && rawAcquisitionDateBs) {
        errors.push({
          field: "acquisitionDateBs",
          message:
            "Fill only one of Acquisition Date or Acquisition Date (BS), not both",
        });
      } else if (rawAcquisitionDateBs) {
        const converted = bsDateToAdDateString(rawAcquisitionDateBs);
        if (!converted) {
          errors.push({
            field: "acquisitionDateBs",
            message: "Acquisition Date (BS) must be a real BS date in YYYY/MM/DD format",
          });
        } else {
          acquisitionDate = converted;
        }
      } else if (rawAcquisitionDate) {
        if (!isRealAdDay(rawAcquisitionDate)) {
          errors.push({
            field: "acquisitionDate",
            message:
              "Acquisition Date must be a valid date in YYYY-MM-DD format",
          });
        } else {
          acquisitionDate = rawAcquisitionDate;
        }
      }
      const valid = errors.length === 0;
      return {
        rowNumber: row.rowNumber,
        valid,
        errors,
        preview: {
          title: title ?? null,
          author: author ?? null,
          categoryName: categoryName ?? null,
          quantity: String(quantity),
          // Resolved to the day that will actually be written, so the admin
          // sees the AD value a BS cell was converted to. `null` means "today".
          acquisitionDate,
        },
        resolved: valid
          ? {
              title: (title as string).trim(),
              author: (author as string).trim(),
              isbn: isbn?.trim() || null,
              categoryId: categoryId as string,
              description: row.description?.trim() || undefined,
              publisher: row.publisher?.trim() || undefined,
              publishedYear: publishedYear ?? undefined,
              acquisitionDate: acquisitionDate ?? undefined,
              language: row.language?.trim() || undefined,
              quantity,
            }
          : null,
      };
    });

    return {
      rows: resultRows,
      summary: summarizeBulkRows(resultRows),
      missingCategories: [...missingCategoryNames.values()],
    };
  }

  async bulkValidateBooks(rows: BulkBookRow[]) {
    const result = await this.validateBookRowsInternal(rows);
    return {
      rows: result.rows.map(({ resolved: _resolved, ...rest }) => rest),
      summary: result.summary,
      extra: { missingCategories: result.missingCategories },
    };
  }

  async bulkCommitBooks(rows: BulkBookRow[]) {
    const result = await this.validateBookRowsInternal(rows);
    if (result.summary.invalid > 0) {
      throw createServiceError(
        "Some rows are still invalid — fix them and re-upload before importing",
        400,
      );
    }

    const resolvedByRow = new Map(result.rows.map((r) => [r.rowNumber, r.resolved!]));
    const totalCopies = rows.reduce((sum, row) => sum + resolvedByRow.get(row.rowNumber)!.quantity, 0);
    const barcodes = await this.generateBarcodes(totalCopies);

    const schoolId = getCurrentSchoolId();
    let barcodeCursor = 0;
    let createdBooks = 0;

    await libraryPrisma.$transaction(
      async (tx) => {
        for (const row of rows) {
          const resolved = resolvedByRow.get(row.rowNumber)!;
          const rowBarcodes = barcodes.slice(barcodeCursor, barcodeCursor + resolved.quantity);
          barcodeCursor += resolved.quantity;

          const createCopies = rowBarcodes.map((barcode) => ({
            schoolId,
            barcode,
            status: LibraryBookCopyStatus.available,
            condition: "good",
            location: "Main Library",
            // Resolved from the Acquisition Date / (BS) columns when the row
            // supplied one, otherwise today — not the import moment, which is
            // what this hardcoded before.
            addedAt: resolveAcquiredAt(resolved.acquisitionDate),
          }));

          await tx.libraryBook.create({
            data: {
              schoolId,
              title: resolved.title,
              author: resolved.author,
              isbn: resolved.isbn,
              categoryId: resolved.categoryId,
              description: resolved.description,
              publisher: resolved.publisher,
              publishedYear: resolved.publishedYear,
              language: resolved.language,
              totalCopies: createCopies.length,
              availableCopies: createCopies.length,
              copies: { create: createCopies },
            },
          });
          createdBooks += 1;
        }
      },
      // One create() per row — each book needs its own slice of barcodes,
      // and Prisma's createManyAndReturn doesn't guarantee its returned rows
      // stay in input order, so batching this without per-row correlation
      // risks attaching the wrong barcodes to the wrong title. A
      // large-but-realistic import can exceed Prisma's 5s default before
      // this loop finishes, so give it more room instead.
      { timeout: 60_000 },
    );

    return { created: createdBooks, totalCopies };
  }
}

export const libraryService = new LibraryService();
