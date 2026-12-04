import { NextRequest } from "next/server";
import { proxyApiRequestToBackend } from "@/lib/server/backend-api-proxy";

export const GET = (req: NextRequest) => {
  return proxyApiRequestToBackend(req, "GET");
};
