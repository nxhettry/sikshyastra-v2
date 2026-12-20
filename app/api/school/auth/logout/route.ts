import { clearedSessionCookie, sessionTokenFrom } from "@/lib/server/auth/session-cookie";
import { logout } from "@/lib/server/auth/service";
import { noContent } from "@/lib/server/core/http";
import { publicSchoolHandler } from "@/lib/server/core/tenant-route";

/** Public on purpose: an expired session can still clear its cookie. */
export const POST = publicSchoolHandler(async ({ req, meta }) => {
  await logout(sessionTokenFrom(req.headers.get("cookie")), meta);
  const res = noContent();
  res.headers.append("set-cookie", clearedSessionCookie());
  return res;
});
