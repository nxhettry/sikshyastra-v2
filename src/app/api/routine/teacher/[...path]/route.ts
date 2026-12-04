import { NextRequest } from "next/server";
import { proxyApiRequestToBackend } from "@/lib/server/backend-api-proxy";

// Derived teacher timetables (/api/routine/teacher/me and /:teacherId). Without
// this the path matched no handler and Next served its 404 page.
export const GET = (req: NextRequest) => proxyApiRequestToBackend(req, "GET");
