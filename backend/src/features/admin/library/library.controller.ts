import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ZodIssue } from "zod";
import {
  barcodeActionSchema,
  barcodeParamSchema,
  bulkBookRowsSchema,
  createBookSchema,
  createCategorySchema,
  idParamSchema,
  listBooksQuerySchema,
  listTransactionsQuerySchema,
  listUsersQuerySchema,
  payFineSchema,
  tokenPayloadSchema,
  transactionActionSchema,
  updateBookSchema,
  updateSettingsSchema,
  userHistoryQuerySchema,
  userSearchQuerySchema,
} from "./library.dto";
import {
  ServiceError,
  libraryService,
} from "./library.service";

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
  error?: unknown
) => {
  return res.status(statusCode).json({
    success: false,
    message,
    error,
    data: null,
  });
};

const mapZodErrors = (issues: ZodIssue[]) => {
  return issues.map((issue) => ({
    field: issue.path.join("."),
    message: issue.message,
  }));
};

const readAccessToken = (req: Request): string | null => {
  const rawCookie = req.headers.cookie;
  if (!rawCookie) {
    return null;
  }

  const cookies = rawCookie.split(";");
  for (const cookie of cookies) {
    const trimmed = cookie.trim();
    if (!trimmed.startsWith("accessToken=")) {
      continue;
    }

    const token = trimmed.slice("accessToken=".length);
    return token ? decodeURIComponent(token) : null;
  }

  return null;
};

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

  return {
    success: true as const,
    payload: parsed.data,
  };
};

// Library permission keys — any in the list satisfies the requirement.
const LIBRARY_VIEW_PERMISSIONS = [
  "library:view",
  "library:books:manage",
  "library:transactions:manage",
  "library:settings:manage",
];
const LIBRARY_BOOKS_PERMISSIONS = ["library:books:manage"];
const LIBRARY_TRANSACTIONS_PERMISSIONS = ["library:transactions:manage"];
const LIBRARY_SETTINGS_PERMISSIONS = ["library:settings:manage"];

const enforce = (req: Request, required: string[]) => {
  const auth = getAuthenticatedUser(req);
  if (!auth.success) return auth;

  const granted = auth.payload.permissions ?? [];
  const allowed = required.some((permission) => granted.includes(permission));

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
      serviceError.details
    );
  }

  return sendError(res, fallbackMessage, 500, error);
};

class LibraryController {
  async getBarcodes(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_BOOKS_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    try {
      const result = await libraryService.handleBarcodeAction({
        action: "generateSingle",
      });
      return res.status(200).json(result);
    } catch (error) {
      const serviceError = error as ServiceError;
      return res.status(serviceError.statusCode || 500).json({
        error: serviceError.message || "Internal server error",
      });
    }
  }

  async postBarcodes(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_BOOKS_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsed = barcodeActionSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return res.status(400).json({
        error: firstIssue?.message || "Invalid request payload",
      });
    }

    try {
      const result = await libraryService.handleBarcodeAction(parsed.data);
      return res.status(200).json(result);
    } catch (error) {
      const serviceError = error as ServiceError;
      return res.status(serviceError.statusCode || 500).json({
        error: serviceError.message || "Internal server error",
      });
    }
  }

  async listBooks(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsed = listBooksQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const data = await libraryService.listBooks(parsed.data);
      return sendSuccess(res, data, "Books fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch books");
    }
  }

  async createBook(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_BOOKS_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsed = createBookSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const data = await libraryService.createBook(parsed.data);
      return sendSuccess(res, data, "Book created successfully", 201);
    } catch (error) {
      return handleError(res, error, "Failed to create book");
    }
  }

  async bulkValidateBooks(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_BOOKS_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsed = bulkBookRowsSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const data = await libraryService.bulkValidateBooks(parsed.data.rows);
      return sendSuccess(res, data);
    } catch (error) {
      return handleError(res, error, "Failed to validate books");
    }
  }

  async bulkCommitBooks(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_BOOKS_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsed = bulkBookRowsSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsed.error.issues));
    }

    try {
      const data = await libraryService.bulkCommitBooks(parsed.data.rows);
      return sendSuccess(res, data, "Books imported successfully", 201);
    } catch (error) {
      return handleError(res, error, "Failed to import books");
    }
  }

  async getBookById(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = idParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    }

    try {
      const data = await libraryService.getBookById(parsedParams.data.id);
      return sendSuccess(res, data, "Book fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch book");
    }
  }

  async updateBook(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_BOOKS_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = idParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    }

    const parsedBody = updateBookSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedBody.error.issues));
    }

    try {
      const data = await libraryService.updateBook(parsedParams.data.id, parsedBody.data);
      return sendSuccess(res, data, "Book updated successfully");
    } catch (error) {
      return handleError(res, error, "Failed to update book");
    }
  }

  async deleteBook(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_BOOKS_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = idParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    }

    try {
      await libraryService.deleteBook(parsedParams.data.id);
      return sendSuccess(res, null, "Book deleted successfully");
    } catch (error) {
      return handleError(res, error, "Failed to delete book");
    }
  }

  async getBookByBarcode(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = barcodeParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    }

    try {
      const data = await libraryService.getBookByBarcode(parsedParams.data.barcode);
      return sendSuccess(res, data, "Book fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch book");
    }
  }

  async listCategories(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const activeOnlyRaw = req.query.activeOnly;
    const activeOnly =
      (typeof activeOnlyRaw === "string" && activeOnlyRaw === "true") || false;

    try {
      const data = await libraryService.listCategories(activeOnly);
      return sendSuccess(res, data, "Categories fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch categories");
    }
  }

  async createCategory(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_BOOKS_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedBody = createCategorySchema.safeParse(req.body);
    if (!parsedBody.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedBody.error.issues));
    }

    try {
      const data = await libraryService.createCategory(parsedBody.data);
      return sendSuccess(res, data, "Category created successfully", 201);
    } catch (error) {
      return handleError(res, error, "Failed to create category");
    }
  }

  async getStats(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    try {
      const data = await libraryService.getStats();
      return sendSuccess(res, data, "Library statistics fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch library statistics");
    }
  }

  async listUsers(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedQuery = listUsersQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedQuery.error.issues));
    }

    try {
      const data = await libraryService.listUsers(parsedQuery.data);
      return sendSuccess(res, data, "Library users fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch library users");
    }
  }

  async searchUsers(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedQuery = userSearchQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedQuery.error.issues));
    }

    try {
      const data = await libraryService.searchUsers(parsedQuery.data.q);
      return sendSuccess(res, data, "Users fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to search users");
    }
  }

  async getUserActiveBooks(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = idParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    }

    try {
      const data = await libraryService.getUserActiveBooks(parsedParams.data.id);
      return sendSuccess(res, data, "User active books fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch user data");
    }
  }

  async getUserHistory(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = idParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    }

    const parsedQuery = userHistoryQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedQuery.error.issues));
    }

    try {
      const data = await libraryService.getUserHistory(
        parsedParams.data.id,
        parsedQuery.data
      );
      return sendSuccess(res, data, "User history fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch user history");
    }
  }

  async listTransactions(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedQuery = listTransactionsQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedQuery.error.issues));
    }

    try {
      const data = await libraryService.listTransactions(parsedQuery.data);
      return res.status(200).json({
        success: true,
        message: "Transactions fetched successfully",
        data: data.transactions,
        pagination: data.pagination,
      });
    } catch (error) {
      return handleError(res, error, "Failed to fetch transactions");
    }
  }

  async getTransactionById(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = idParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    }

    try {
      const data = await libraryService.getTransactionById(parsedParams.data.id);
      return sendSuccess(res, data, "Transaction fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch transaction");
    }
  }

  async createTransaction(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_TRANSACTIONS_PERMISSIONS);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsedBody = transactionActionSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedBody.error.issues));
    }

    try {
      const result = await libraryService.processTransactionAction(
        parsedBody.data,
        auth.payload.userId
      );

      if (parsedBody.data.action === "return") {
        const returnResult = result as {
          transaction: unknown;
          fineAmount: number;
        };

        return res.status(200).json({
          success: true,
          message: "Book returned successfully",
          data: returnResult.transaction,
          fineAmount: returnResult.fineAmount,
        });
      }

      return sendSuccess(res, result, "Book issued successfully");
    } catch (error) {
      return handleError(res, error, "Failed to process transaction");
    }
  }

  async getTransactionByBarcode(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedParams = barcodeParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    }

    try {
      const data = await libraryService.getTransactionByBarcode(parsedParams.data.barcode);
      return sendSuccess(res, data, "Transaction fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch transaction");
    }
  }

  async payFine(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_TRANSACTIONS_PERMISSIONS);
    if (!auth.success) {
      return sendError(res, auth.message, auth.statusCode);
    }

    const parsedParams = idParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedParams.error.issues));
    }

    const parsedBody = payFineSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedBody.error.issues));
    }

    try {
      const data = await libraryService.payFine(parsedParams.data.id, parsedBody.data.amount);
      return sendSuccess(res, data, "Fine paid successfully");
    } catch (error) {
      return handleError(res, error, "Failed to process fine payment");
    }
  }

  async getSettings(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_VIEW_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    try {
      const data = await libraryService.getSettings();
      return sendSuccess(res, data, "Library settings fetched successfully");
    } catch (error) {
      return handleError(res, error, "Failed to fetch library settings");
    }
  }

  async updateSettings(req: Request, res: Response) {
    const auth = enforce(req, LIBRARY_SETTINGS_PERMISSIONS);
    if (!auth.success) return sendError(res, auth.message, auth.statusCode);
    const parsedBody = updateSettingsSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return sendError(res, "Validation failed", 400, mapZodErrors(parsedBody.error.issues));
    }

    try {
      const data = await libraryService.updateSettings(parsedBody.data);
      return sendSuccess(res, data, "Library settings updated successfully");
    } catch (error) {
      return handleError(res, error, "Failed to update library settings");
    }
  }

}

export const libraryController = new LibraryController();
