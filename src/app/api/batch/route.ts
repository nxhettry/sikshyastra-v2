import { NextRequest } from "next/server";
import { proxyApiRequestToBackend } from "@/lib/server/backend-api-proxy";

export const GET = (req: NextRequest) => proxyApiRequestToBackend(req, "GET");
export const POST = (req: NextRequest) => proxyApiRequestToBackend(req, "POST");
