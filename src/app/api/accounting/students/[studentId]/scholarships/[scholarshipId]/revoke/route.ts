import { NextRequest } from "next/server";
import { proxyApiRequestToBackend } from "@/lib/server/backend-api-proxy";

export const PUT = (req: NextRequest) => proxyApiRequestToBackend(req, "PUT");
