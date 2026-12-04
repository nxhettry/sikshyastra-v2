import { NextRequest } from "next/server";
import { proxyApiRequestToBackend } from "@/lib/server/backend-api-proxy";

// Catch-all proxy: forwards every /api/platform/** request (any method) to the
// Express backend verbatim — platform auth + school provisioning endpoints.
export const GET = (req: NextRequest) => proxyApiRequestToBackend(req, "GET");
export const POST = (req: NextRequest) => proxyApiRequestToBackend(req, "POST");
export const PUT = (req: NextRequest) => proxyApiRequestToBackend(req, "PUT");
export const PATCH = (req: NextRequest) => proxyApiRequestToBackend(req, "PATCH");
export const DELETE = (req: NextRequest) => proxyApiRequestToBackend(req, "DELETE");
