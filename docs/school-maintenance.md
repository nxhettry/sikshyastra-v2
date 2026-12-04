# School maintenance mode

Apply the additive migration before deploying the updated backend:

```powershell
cd backend
npx prisma migrate deploy --config prisma.config.ts
npx prisma generate --config prisma.config.ts
npm run build
```

Deploy the frontend after the backend. Existing schools default to maintenance off.

Use Maintenance mode in /platform/schools or a school's Overview tab. All school roles are blocked; platform and direct database maintenance remain available. The switch is separate from suspension and archiving. New API requests check the database; visible open pages check every 30 seconds and on focus/reconnection.

Requests and transactions already admitted may finish. Before editing data, verify that prior requests and billing transactions have completed using server logs/database activity. This feature does not track a verified quiet state.

Attendance uploads return 503 while paused. Devices must retain and retry rejected records; confirm device retry behavior operationally. Billing stops between transactions, and existing duplicate-safe catch-up runs on the next scheduled or authorized manual run. Disabling maintenance does not trigger billing.

Verify with two staging schools: enable A, check desktop/mobile/PWA and existing sessions, confirm B and /platform work, then disable A and retry. Confirm the new service worker activates so the old dashboard offline cache is removed. A disconnected browser cannot learn a new server flag until it reconnects.

Focused HTTP regression tests (mock database, no production writes):

```powershell
node backend/scripts/test-maintenance.cjs
npm --prefix backend run typecheck
npx tsc --noEmit
npm run build
```
