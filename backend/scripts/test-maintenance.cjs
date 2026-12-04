const path = require('node:path');
process.env.TS_NODE_PROJECT = path.resolve(__dirname, '../tsconfig.json');
require('../../node_modules/ts-node/register/transpile-only');
const assert = require('node:assert/strict');
const express = require('../node_modules/express');
const jwt = require('../node_modules/jsonwebtoken');
process.env.JWT_SECRET = 'maintenance-test-secret';
const schools = new Map([['a', { isMaintenance: false }], ['b', { isMaintenance: false }]]);
let databaseDown = false;
const prismaPath = require.resolve('../src/lib/prisma.ts');
require.cache[prismaPath] = { id: prismaPath, filename: prismaPath, loaded: true, exports: { __esModule: true, default: { school: { findUnique: async ({ where }) => {
  if (databaseDown) throw new Error('database unavailable');
  return schools.get(where.id || where.slug) || null;
} } } } };
const { authenticate } = require('../src/lib/middleware/authenticate');
const { platformAuthenticate } = require('../src/lib/middleware/platform-authenticate');
const { schoolStatus } = require('../src/features/auth/school-status');
const { updateSchoolSchema } = require('../src/features/platform/platform.dto');
const { getCurrentSchoolId } = require('../src/lib/tenant-context');
let deviceWrites = 0;
function stub(file, exports) { const id = require.resolve(file); require.cache[id] = { id, filename: id, loaded: true, exports }; }
stub('../src/features/attendance/attendance.service', { attendanceService: { syncAttendanceLogs: async () => { deviceWrites++; return { success: true }; } } });
stub('../src/lib/device-secret', { verifyDeviceSecret: async secret => secret === 'valid' });
stub('../src/lib/school-lookup', { findSchoolBySlug: async slug => schools.has(slug) ? { id: slug, isActive: true, attendanceDeviceSecretHash: 'hash', ...schools.get(slug) } : null });
let billingWrites = 0;
stub('../src/features/accounting/accounting.service', { accountingService: {} });
stub('../src/features/accounting/scholarship.service', { scholarshipService: { expireElapsed: async () => {} } });
stub('../src/features/accounting/accounting.repo', {
  accountingAdmissionRepo: { findMany: async () => [
    { id: 'first', studentUserId: 'u', admissionDate: new Date('2026-11-01') },
    { id: 'second', studentUserId: 'u', admissionDate: new Date('2026-11-01') },
  ] },
  monthlyBillingRunRepo: { findMany: async () => [] },
  userRepo: { findMany: async () => [] }, studentProfileRepo: { findMany: async () => [] },
});
const { monthlyBillingService } = require('../src/features/accounting/monthly-billing.service');
const { runWithSchool } = require('../src/lib/tenant-context');
monthlyBillingService.billOneAdmission = async ({ admission }) => {
  billingWrites++;
  schools.get('a').isMaintenance = true;
  return { admissionId: admission.id, status: 'success', amount: 1 };
};
const { attendanceController } = require('../src/features/attendance/attendance.controller');
const app = express();
app.use(express.json());
app.post('/sync', (req, res) => attendanceController.syncAttendance(req, res));
let writes = 0;
app.get('/status', schoolStatus);
app.get('/data', authenticate, (_, res) => res.json({ school: getCurrentSchoolId() }));
app.post('/data', authenticate, (_, res) => { writes++; res.json({ ok: true }); });
app.get('/platform', platformAuthenticate, (_, res) => res.json({ ok: true }));
app.use((err, req, res, next) => res.status(500).json({ error: 'unavailable' }));
const cookie = (id, role = 'admin') => 'accessToken=' + jwt.sign({ type: 'school', userId: 'u', schoolId: id, schoolSlug: id, schoolName: id, username: 'u', fullname: 'User', role }, process.env.JWT_SECRET);
(async () => {
 const server = app.listen(0, '127.0.0.1');
 await new Promise(resolve => server.once('listening', resolve));
 const base = 'http://127.0.0.1:' + server.address().port;
 const call = (route, session, method = 'GET') => fetch(base + route, { method, headers: session ? { cookie: session } : {} });
 try {
  const oldSession = cookie('a');
  assert.equal((await call('/data', oldSession)).status, 200);
  schools.get('a').isMaintenance = true;
  for (const role of ['admin', 'principal', 'teacher', 'student', 'guardian', 'accountant']) {
   for (const method of ['GET', 'POST']) {
    const response = await call('/data', cookie('a', role), method);
    assert.equal(response.status, 503);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal((await response.json()).error.code, 'SCHOOL_MAINTENANCE');
   }
  }
  assert.equal(writes, 0);
  const sync = (schoolSlug, secret = 'valid') => fetch(base + '/sync', { method: 'POST', headers: { 'content-type': 'application/json', 'x-device-secret': secret }, body: JSON.stringify({ schoolSlug, logs: [{ biometricId: '1', timestamp: '2026-11-02T10:00:00Z' }] }) });
  assert.equal((await sync('a')).status, 503);
  assert.equal(deviceWrites, 0);
  assert.equal((await sync('a', 'invalid')).status, 401);
  assert.equal((await sync('b')).status, 200);
  assert.equal(deviceWrites, 1);
  assert.equal((await call('/data', oldSession)).status, 503);
  assert.deepEqual(await (await call('/data', cookie('b'))).json(), { school: 'b' });
  const status = await call('/status?schoolSlug=b', oldSession);
  assert.deepEqual((await status.json()).data, { isMaintenance: true });
  assert.deepEqual((await (await call('/status?schoolSlug=a')).json()).data, { isMaintenance: true });
  assert.equal((await call('/status?schoolSlug=missing')).status, 404);
  assert.equal((await call('/data')).status, 401);
  assert.equal((await call('/platform', oldSession)).status, 401);
  const platform = 'platformAccessToken=' + jwt.sign({ type: 'platform', platformAdminId: 'p', email: 'p@example.com', fullname: 'Platform' }, process.env.JWT_SECRET);
  assert.equal((await call('/platform', platform + '; ' + oldSession)).status, 200);
  databaseDown = true;
  assert.equal((await call('/data', cookie('b'))).status, 500);
  databaseDown = false;
  schools.get('a').isMaintenance = false;
  assert.equal((await call('/data', oldSession)).status, 200);
  assert.equal(updateSchoolSchema.safeParse({ isMaintenance: 'true' }).success, false);
  assert.equal(updateSchoolSchema.safeParse({ isMaintenance: true }).success, true);
  const result = await runWithSchool('a', () => monthlyBillingService.runMonthlyBillingForSchool({ billingMonth: '2026-11' }));
  assert.equal(result.successCount, 1);
  assert.equal(billingWrites, 1, 'running billing must stop before the next transaction');
  await assert.rejects(runWithSchool('a', () => monthlyBillingService.runMonthlyBillingForSchool()), error => error.details.code === 'SCHOOL_MAINTENANCE');
  assert.equal(billingWrites, 1);
  console.log('Maintenance HTTP checks passed: roles, existing sessions, isolation, platform access, status, failure handling, restoration, validation.');
 } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
