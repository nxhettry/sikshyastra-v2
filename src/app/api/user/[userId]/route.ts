import { NextRequest } from "next/server";
import { proxyApiRequestToBackend } from "@/lib/server/backend-api-proxy";

export const PATCH = async (req: NextRequest) => {
  return proxyApiRequestToBackend(req, "PATCH");
};

export const DELETE = async (req: NextRequest) => {
  return proxyApiRequestToBackend(req, "DELETE");
};
