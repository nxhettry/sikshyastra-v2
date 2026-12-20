import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { runWithSchool } from "@/lib/server/core/tenant";
import { pageTenant } from "@/lib/server/core/tenant-route";
import { LOGIN_PATH } from "@/lib/shared/auth";
import { type AuthSession, resolveSession } from "./service";
import { sessionTokenFrom } from "./session-cookie";

/** The signed-in session of the school page being rendered, or null. Render callers inside `<Suspense>`. */
export const pageSession = async (): Promise<AuthSession | null> => {
  const tenant = await pageTenant();
  if (tenant?.kind !== "school") return null;
  const token = sessionTokenFrom((await headers()).get("cookie"));
  return runWithSchool(tenant.schoolId, () => resolveSession(token));
};

/** For pages behind sign-in: the session, or a redirect to the sign-in page that comes back here. */
export const requirePageSession = async (returnTo: string): Promise<AuthSession> => {
  const session = await pageSession();
  if (!session) redirect(`${LOGIN_PATH}?next=${encodeURIComponent(returnTo)}`);
  return session;
};
