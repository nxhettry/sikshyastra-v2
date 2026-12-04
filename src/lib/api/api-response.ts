import { NextResponse } from "next/server";
import { IApiResponse } from "./types";

export class ApiResponse {
  static success<T>(
    data: T | null,
    message: string = "Success",
    statusCode: number = 200
  ) {
    const responseBody: IApiResponse<T> = {
      success: true,
      message,
      data,
    };
    return NextResponse.json(responseBody, { status: statusCode });
  }

  static error(message: string, statusCode: number = 500, errors?: unknown) {
    const responseBody: IApiResponse<null> = {
      success: false,
      message,
      error: errors,
      data: null,
    };
    return NextResponse.json(responseBody, { status: statusCode });
  }
}
