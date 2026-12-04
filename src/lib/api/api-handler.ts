import { NextRequest, NextResponse } from "next/server";
import { ApiError } from "./api-error";
import { ApiResponse } from "./api-response";

type ApiHandler = (req: NextRequest, ...args: unknown[]) => Promise<NextResponse | undefined | void>;

export const apiHandler = (handler: ApiHandler) => {
  return async (req: NextRequest, ...args: unknown[]) => {
    try {
      return (await handler(req, ...args)) ?? ApiResponse.error("No response", 500);
    } catch (err) {
      if (err instanceof ApiError) {
        return ApiResponse.error(err.message, err.statusCode, err.errors);
      }

      if (err instanceof Error && err.name === "ZodError") {
        return ApiResponse.error("Validation Error", 400, (err as { issues?: unknown }).issues);
      }

      console.error("Unknown API Error:", err);
      return ApiResponse.error("Internal Server Error", 500);
    }
  };
};
