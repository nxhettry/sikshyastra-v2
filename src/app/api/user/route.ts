import { NextRequest } from "next/server";
import { proxyApiRequestToBackend } from "@/lib/server/backend-api-proxy";

export const POST = async (req: NextRequest) => {
  return proxyApiRequestToBackend(req, "POST");
};

export const GET = async (req: NextRequest) => {
  return proxyApiRequestToBackend(req, "GET");
};
