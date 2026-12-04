const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');

function load(relativePath, modules = {}) {
  const source = fs.readFileSync(path.join(__dirname, '../backend/src/features', relativePath), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const exports = {};
  vm.runInNewContext(code, { exports, require: name => modules[name] ?? {}, console });
  return exports;
}

test('Account includes student-wide Dharauti without admission and selects only public fields', async () => {
  let query;
  let records = [{ id: 'd', type: 'deposit', amount: 500, runningBalance: 500,
    description: 'Security deposit', isVoided: false, createdAt: new Date() }];
  const { accountingService } = load('accounting/accounting.service.ts', {
    './ledger-balance': load('accounting/ledger-balance.ts'),
    './accounting.repo': {
      userRepo: { findUnique: async () => ({ id: 'student-a', role: 'student' }) },
      accountingAdmissionRepo: { findMany: async () => [] },
      accountingPrisma: { dharautiTransaction: { findMany: async args => { query = args; return records; } } },
    },
  });
  accountingService.getClassAndBatchMaps = async () => ({ classMap: new Map(), batchMap: new Map() });
  const result = await accountingService.getStudentAccount('student-a', 'other-year');
  assert.equal(result.admission, null);
  assert.equal(result.dharauti.balance, 500);
  assert.equal(query.where.studentUserId, 'student-a');
  assert.equal(Object.keys(query.where).length, 1);
  assert.equal(query.orderBy.createdAt, 'desc');
  assert.deepEqual(Object.keys(query.select).sort(), ['amount', 'createdAt', 'description', 'id', 'isVoided', 'runningBalance', 'type']);
  records = [];
  const empty = await accountingService.getStudentAccount('student-a');
  assert.equal(empty.dharauti.balance, 0);
  assert.equal(empty.dharauti.transactions.length, 0);
});

test('Guardian account rejects unlinked students before reading fee or deposit data', async () => {
  let reads = 0;
  const { guardianService } = load('guardian/guardian.service.ts', {
    '../accounting/accounting.service': { accountingService: { getStudentAccount: async () => { reads++; } } },
  });
  guardianService.verifyGuardianStudentLink = async () => false;
  await assert.rejects(guardianService.getChildDataForGuardian('parent', 'other-student', 'account', {}), error => error.statusCode === 403);
  assert.equal(reads, 0);
});
