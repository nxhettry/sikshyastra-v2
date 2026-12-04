import { NextRequest } from "next/server";
import { proxyApiRequestToBackend } from "@/lib/server/backend-api-proxy";

export const GET = async (req: NextRequest) => {
  return proxyApiRequestToBackend(req, "GET");
};

export const PUT = async (req: NextRequest) => {
  return proxyApiRequestToBackend(req, "PUT");
};

export const DELETE = async (req: NextRequest) => {
  return proxyApiRequestToBackend(req, "DELETE");
};
