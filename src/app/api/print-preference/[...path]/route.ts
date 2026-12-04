import { NextRequest } from "next/server";
import { proxyApiRequestToBackend } from "@/lib/server/backend-api-proxy";

// Catch-all proxy: forwards every /api/print-preference/** request to the
// Express backend verbatim (list, get-by-docKind, set-by-docKind).
export const GET = (req: NextRequest) => proxyApiRequestToBackend(req, "GET");
export const PUT = (req: NextRequest) => proxyApiRequestToBackend(req, "PUT");
