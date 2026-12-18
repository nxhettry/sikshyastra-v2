import "server-only";
import { env } from "./env";
import { forbidden } from "./errors";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF check for every state-changing request, on top of SameSite cookies. Each school is its own
 * origin (`<slug>.APP_DOMAIN`), so the `Origin` header must equal the origin of the host the
 * request was sent to; one school's pages can never post to another's. Without `Origin` only
 * `Sec-Fetch-Site: same-origin` is accepted.
 */
export const assertSameOrigin = (req: Request): void => {
  if (SAFE_METHODS.has(req.method.toUpperCase())) return;

  const origin = req.headers.get("origin");
  if (origin === null) {
    if (req.headers.get("sec-fetch-site") === "same-origin") return;
    throw forbidden("Cross-origin request refused");
  }

  const host = req.headers.get("host");
  if (host && origin === `${env().APP_PROTOCOL}://${host.toLowerCase()}`) return;
  throw forbidden("Cross-origin request refused");
};
