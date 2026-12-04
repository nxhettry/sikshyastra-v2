import { NextRequest, NextResponse } from "next/server";

type ProxyMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

const rawBackendApiBaseUrl =
  process.env.BACKEND_API_BASE_URL ||
  process.env.BACKEND_API_URL ||
  "http://localhost:8080";

const backendApiBaseUrl = rawBackendApiBaseUrl.replace(/\/+$/, "");

// x-device-secret authenticates the unattended biometric agent on /attendance/sync.
const FORWARDED_REQUEST_HEADERS = [
  "cookie",
  "accept",
  "content-type",
  "user-agent",
  "x-device-secret",
] as const;

export const proxyApiRequestToBackend = async (
  req: NextRequest,
  method: ProxyMethod,
) => {
  try {
    const targetUrl = `${backendApiBaseUrl}${req.nextUrl.pathname}${req.nextUrl.search}`;

    const headers = new Headers();
    for (const name of FORWARDED_REQUEST_HEADERS) {
      const value = req.headers.get(name);
      if (value) headers.set(name, value);
    }

    const requestInit: RequestInit = {
      method,
      headers,
      cache: "no-store",
    };

    if (method !== "GET") {
      const body = await req.text();
      if (body.length > 0) {
        requestInit.body = body;
      }
    }

    const backendResponse = await fetch(targetUrl, requestInit);
    const backendContentType =
      backendResponse.headers.get("content-type") || "";
    const rawResponseBody = await backendResponse.text();

    let response: NextResponse;

    if (backendContentType.includes("application/json")) {
      let parsedBody: unknown = null;

      if (rawResponseBody) {
        try {
          parsedBody = JSON.parse(rawResponseBody);
        } catch {
          parsedBody = {
            success: false,
            message: "Received invalid JSON response from backend",
            data: null,
          };
        }
      }

      response = NextResponse.json(parsedBody, {
        status: backendResponse.status,
      });
    } else {
      response = new NextResponse(rawResponseBody, {
        status: backendResponse.status,
      });

      if (backendContentType) {
        response.headers.set("content-type", backendContentType);
      }
    }

    const getSetCookie = (
      backendResponse.headers as unknown as {
        getSetCookie?: () => string[];
      }
    ).getSetCookie;

    const setCookieHeaders =
      typeof getSetCookie === "function"
        ? getSetCookie.call(backendResponse.headers)
        : [backendResponse.headers.get("set-cookie")].filter(
            (header): header is string => Boolean(header),
          );

    for (const setCookieHeader of setCookieHeaders) {
      response.headers.append("set-cookie", setCookieHeader);
    }

    for (const name of ["cache-control", "retry-after"]) {
      const value = backendResponse.headers.get(name);
      if (value) response.headers.set(name, value);
    }
    return response;
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: "Failed to reach backend API",
        error: error instanceof Error ? error.message : "Unknown error",
        data: null,
      },
      { status: 502 },
    );
  }
};
