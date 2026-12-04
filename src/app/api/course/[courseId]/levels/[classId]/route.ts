import { NextRequest } from "next/server";
import { proxyApiRequestToBackend } from "@/lib/server/backend-api-proxy";

export const PATCH = (req: NextRequest) => proxyApiRequestToBackend(req, "PATCH");
