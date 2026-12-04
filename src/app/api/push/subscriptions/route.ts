import { NextRequest } from "next/server";
import { proxyApiRequestToBackend } from "@/lib/server/backend-api-proxy";

export const POST = (req: NextRequest) => proxyApiRequestToBackend(req, "POST");
export const DELETE = (req: NextRequest) => proxyApiRequestToBackend(req, "DELETE");
