import { sessionCookie } from "@/lib/server/auth/session-cookie";
import { login } from "@/lib/server/auth/service";
import { json, parseJson } from "@/lib/server/core/http";
import { publicSchoolHandler } from "@/lib/server/core/tenant-route";
import { type LoginResult, loginSchema } from "@/lib/shared/auth";

const MAX_BODY_BYTES = 4 * 1024;

export const POST = publicSchoolHandler(async ({ req, meta }) => {
  const input = await parseJson(req, loginSchema, MAX_BODY_BYTES);
  const outcome = await login(input, meta);
  const res = json<LoginResult>({ user: outcome.user });
  res.headers.append("set-cookie", sessionCookie(outcome.token, outcome.cookieExpiresAt));
  res.headers.set("cache-control", "no-store");
  return res;
});
