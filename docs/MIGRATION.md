# MongoDB → Prisma/PostgreSQL Migration

**Status: complete.** Every Next.js API route under `src/app/api/` now proxies to the Express + Prisma backend in `backend/src/features/`. No Mongoose, no `connectToDatabase`, no MongoDB models, no `src/models/`, no `src/db/` left in the Next.js layer.

## Final state

- Every route under `src/app/api/<feature>/` is a one-line proxy:

  ```ts
  import { NextRequest } from "next/server";
  import { proxyApiRequestToBackend } from "@/lib/server/backend-api-proxy";

  export const GET = (req: NextRequest) => proxyApiRequestToBackend(req, "GET");
  ```

- 17 features, 70+ routes proxied: `academic-year`, `accounting`, `admin/library`, `attendance`, `auth`, `batch`, `class`, `general-ledger`, `guardians`, `logbook`, `notice`, `rbac`, `schedule`, `student-records`, `subject`, `syllabus`, `user`.
- Deleted directories: `src/models/`, `src/db/`, `src/service/auth/`, `src/service/rbac/`, `src/service/family/`.
- Deleted helper: `src/lib/server/barcode-generator.ts` (Mongo-based; backend has its own equivalent).
- Deleted infrastructure: `src/lib/rbac/require-permission.ts` — proxy routes don't auth in Next.js, the backend does.
- Enums that the UI still needs (`NoticeType`, `NoticeAudience`, `PriorityLevel`, plus `INotice`/`IAttachment`/`IExternalLink` types) were lifted out of the Mongoose model into `src/service/notice/types.ts` before the model file was deleted; 4 importers were updated.

## Verification

- `grep mongoose src/` and `grep connectToDatabase src/` both return zero matches.
- `npx tsc --noEmit` reports no broken imports after the deletions.
- Per-feature inventory: every `src/app/api/<feature>/` route uses `proxyApiRequestToBackend`; zero use `@/service/...`, `@/models/...`, `mongoose`, or `connectToDatabase`.

## Notes for follow-up work

- The auth flow is handled entirely by the backend now. The frontend just forwards cookies via the proxy; cookie verification and permission checks happen in `backend/src/features/<feature>/<feature>.controller.ts`.
- If a new endpoint is needed in Next.js, add the handler to the Express backend and create a one-line proxy in `src/app/api/...` — do not reintroduce direct DB access at the Next.js layer.
- The `mongoose` npm dependency in `package.json` is no longer used in `src/`. It can be removed when convenient.
