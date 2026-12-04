// Check the browser-safe helper against the backend without importing the
// backend package into the Next.js module graph.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { test } = require('node:test');

function load(relativePath) {
  const source = fs.readFileSync(path.join(__dirname, '..', relativePath), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  });
  const exports = {};
  // These helpers must be self-contained; a runtime import fails this check.
  new Function('exports', outputText)(exports);
  return exports;
}

const frontend = load('src/lib/student-order.ts');
const backend = load('backend/src/lib/student-order.ts');

test('frontend and backend agree on class, section, roll, and tie ordering', () => {
  const rows = Array.from({ length: 205 }, (_, i) => ({
    id: String(i), name: i % 2 ? 'Amy' : 'Zoe',
    classId: i % 3 ? 'c2' : 'c10', className: i % 3 ? 'Class 2' : 'Class 10',
    sectionId: i % 4 ? 's2' : 's10', sectionName: i % 4 ? 'Section 2' : 'Section 10',
    roll: ['10', '2', '01', '1', 'A10', 'A2', null, '  '][i % 8],
  }));
  rows.push({ id: 'unassigned', name: 'Amy', roll: '1' });
  assert.deepEqual([...rows].sort(frontend.compareStudentOrder), [...rows].sort(backend.compareStudentOrder));
  const sorted = [...rows].sort(frontend.compareStudentOrder);
  assert.equal(sorted[0].className, 'Class 2');
  assert.equal(sorted.at(-1).id, 'unassigned');
  const rolls = ['10', '2', 'A10', 'A2', null, ' '].map((roll, i) => ({ id: String(i), name: 'Student', roll }));
  assert.deepEqual(rolls.sort(frontend.compareStudentOrder).map(row => row.roll), ['2', '10', 'A2', 'A10', null, ' ']);
});

test('profile conversion preserves optional fields in both implementations', () => {
  for (const studentProfile of [undefined, null, {}, {
    rollNumber: ' 01 ', classId: 'c2', sectionId: 's2',
    class: { name: 'Class 2' }, section: { name: 'Section 2' },
  }]) {
    const user = { id: 'student', fullname: 'Student', studentProfile };
    assert.deepEqual(frontend.profileStudentOrder(user), backend.profileStudentOrder(user));
  }
});
