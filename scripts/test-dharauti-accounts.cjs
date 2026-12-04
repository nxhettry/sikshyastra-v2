const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');
const source = fs.readFileSync(path.join(__dirname, '../backend/src/features/accounting/dharauti-accounts.ts'), 'utf8');
const exportsObject = {};
vm.runInNewContext(ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText, { exports: exportsObject, require: () => ({ getCurrentSchoolId: () => 'school-a' }) });
const { ensureDharautiAccount } = exportsObject;

function harness(existing, parent = { id: 'parent', isActive: true }) {
  const writes = [];
  return { writes, tx: { account: {
    findFirst: async ({ where }) => ['2150', '4450'].includes(where.code) ? existing : parent,
    upsert: async args => { writes.push(args); return { id: 'new', ...args.create }; },
  } } };
}

test('Missing deposit and forfeiture accounts use school-specific defaults and parent', async () => {
  for (const [code, type, subType] of [['2150', 'LIABILITY', 'PAYABLE'], ['4450', 'INCOME', 'OTHER_INCOME']]) {
    const { tx, writes } = harness(null);
    const account = await ensureDharautiAccount(tx, code);
    assert.equal(account.type, type);
    assert.equal(account.subType, subType);
    assert.equal(account.parentId, 'parent');
    assert.equal(writes[0].where.schoolId_code.schoolId, 'school-a');
    assert.equal(writes[0].create.schoolId, 'school-a');
    assert.equal(Object.keys(writes[0].update).length, 0);
  }
});

test('Existing customized accounts are preserved; disabled accounts are not reactivated', async () => {
  for (const isActive of [true, false]) {
    const existing = { id: 'existing', name: 'Custom deposit name', isActive };
    const { tx, writes } = harness(existing);
    assert.equal(await ensureDharautiAccount(tx, '2150'), isActive ? existing : null);
    assert.equal(writes.length, 0);
  }
});

test('Missing parent and unrelated codes do not create accounts', async () => {
  const { tx, writes } = harness(null, null);
  assert.equal(await ensureDharautiAccount(tx, '2150'), null);
  assert.equal(await ensureDharautiAccount(tx, '1111'), null);
  assert.equal(writes.length, 0);
});

test('Concurrent creation never overwrites the winning account', async () => {
  const { tx, writes } = harness(null);
  tx.account.upsert = async args => { writes.push(args); return { id: 'winner', isActive: false }; };
  assert.equal(await ensureDharautiAccount(tx, '2150'), null);
  assert.equal(Object.keys(writes[0].update).length, 0);
});
