import type { SchoolTokenPayload } from "../lib/middleware/authenticate";
import type { PlatformTokenPayload } from "../lib/middleware/platform-authenticate";

declare global {
  namespace Express {
    interface Request {
      auth?: SchoolTokenPayload;
      platformAuth?: PlatformTokenPayload;
    }
  }
}
