// Render the real fee components without a browser or database.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const root = path.resolve(__dirname, '..');

function renderAccount(account, tab = 'dues', extra = {}) {
  const cache = new Map();
  function load(file) {
    file = ['', '.ts', '.tsx'].map(ext => file + ext).find(p => fs.existsSync(p) && fs.statSync(p).isFile());
    if (cache.has(file)) return cache.get(file);
    const exports = {};
    cache.set(file, exports);
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    }).outputText;
    vm.runInNewContext(code, { exports, require(name) {
      if (name === 'react') return { ...React, useState: () => [tab, () => {}] };
      if (name.startsWith('@/')) return load(path.join(root, 'src', name.slice(2)));
      if (name.startsWith('.')) return load(path.resolve(path.dirname(file), name));
      return require(name);
    } });
    return exports;
  }
  const { FeeAccountView } = load(path.join(root, 'src/components/pwa/fees/FeeAccountView.tsx'));
  return renderToStaticMarkup(React.createElement(FeeAccountView, {
    account, isLoading: false, onAdmissionChange() {}, ...extra,
  }));
}

const charge = (id, description, amount) => ({
  id, description, amount, entryType: 'charge', headKey: 'other',
  entryDate: '2026-11-05T00:00:00Z', runningBalance: 0, period: 'admission',
});
const account = {
  admission: { id: 'a', academicYear: '2083', totalCharges: 4900, totalPaid: 1000, totalDiscounts: 0, currentBalance: 3900 },
  admissionsHistory: [], receipts: [],
  balance: { currentBalance: 3900, advanceCredit: 0, buckets: [] },
  ledgerEntries: [charge('1', 'Admission Fee', 1000), charge('2', 'Exam Fee', 2000),
    charge('3', 'Tuition Fee', 1000), charge('4', 'Tuition Fee', 1000),
    charge('5', 'Reversed charge', -100), { ...charge('6', 'Payment', 1000), entryType: 'payment' }],
  dharauti: { balance: 0, transactions: [] },
};

test('Dues shows each signed charge separately, including duplicates, with account payment totals', () => {
  const html = renderAccount(account);
  for (const name of ['Admission Fee', 'Exam Fee', 'Reversed charge', 'Total Paid']) assert.ok(html.includes(name));
  assert.equal((html.match(/Tuition Fee/g) || []).length, 2);
  assert.ok(html.includes('Rs. -100'));
  assert.ok(html.indexOf('Reversed charge') < html.indexOf('Admission Fee'));
  assert.ok(!html.includes('Partly paid'));
  assert.ok(!html.includes('>Payment<'));
});

test('Dharauti is accessible without admission and renders all action history including voids', () => {
  const transactions = ['deposit', 'settlement', 'refund', 'forfeiture', 'void'].map((type, i) => ({
    id: String(i), type, amount: i ? -100 : 500, runningBalance: 500 - i * 100,
    createdAt: '2026-11-05T00:00:00Z', description: 'Deposit history', isVoided: i === 0,
  }));
  const html = renderAccount({ ...account, admission: null, dharauti: { balance: 100, transactions } }, 'dharauti');
  for (const label of ['Current held balance', 'Applied to fee dues', 'Refund', 'Forfeiture', 'Deposit reversal', 'VOIDED', 'all academic years']) assert.ok(html.includes(label));
  assert.ok(!html.includes('Outstanding Balance'));
  assert.equal((html.match(/Balance after:/g) || []).length, 5);
});

test('Empty, unavailable, and loading states do not invent deposit data', () => {
  assert.ok(renderAccount(account, 'dharauti').includes('No Dharauti transactions yet'));
  assert.ok(renderAccount({ ...account, dharauti: undefined }, 'dharauti').includes('details are unavailable'));
  assert.ok(renderAccount({ ...account, ledgerEntries: [] }).includes('Nothing billed yet'));
  assert.ok(renderAccount(undefined).includes('Fee account unavailable'));
  assert.ok(renderAccount(undefined, 'dues', { isLoading: true }).includes('animate-pulse'));
});
