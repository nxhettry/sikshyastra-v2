// Student photo regression checks with isolated storage/API dependencies.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');
const { z } = require('../backend/node_modules/zod');

function load(relativePath, modules = {}) {
  const source = fs.readFileSync(path.join(__dirname, '..', relativePath), 'utf8');
  const code = ts.transpileModule(source, {
    fileName: relativePath,
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const exports = {};
  vm.runInNewContext(code, { exports, require: name => modules[name] ?? {}, URL, Error, console: { error() {} } });
  return exports;
}

const photoUrl = 'https://res.cloudinary.com/school/image/upload/v1/student.jpg';
const dto = load('backend/src/features/student-records/student-records.dto.ts', {
  zod: { z }, '../../lib/student-bulk-shared': { baseBulkStudentRowSchema: z.object({}) },
});

test('photo API accepts only Cloudinary image URLs or removal, never image bytes or student IDs', () => {
  const parse = value => dto.updateMyPhotoSchema.safeParse(value).success;
  assert.equal(parse({ photoUrl }), true);
  assert.equal(parse({ photoUrl: '' }), true);
  for (const value of ['not a URL', 'data:image/png;base64,AAAA', 'https://example.com/image.png',
    'http://res.cloudinary.com/school/image/upload/a.jpg', 'https://res.cloudinary.com.evil.test/school/image/upload/a.jpg',
    'https://res.cloudinary.com/school/raw/upload/file.pdf']) {
    assert.equal(parse({ photoUrl: value }), false, value);
  }
  assert.equal(parse({ photoUrl, userId: 'other-student' }), false);
  assert.equal(parse({ photoUrl, role: 'principal' }), false);
  assert.equal(parse({}), false);
});

test('photo update requires a student session and derives ownership from that session', async () => {
  const calls = [];
  const { studentRecordsController: controller } = load('backend/src/features/student-records/student-records.controller.ts', {
    './student-records.dto': dto,
    './student-records.service': { studentRecordsService: { updateMyPhoto: async (...args) => {
      calls.push(args); return { photoUrl: args[1] };
    } } },
  });
  const res = { status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } };
  await controller.updateMyPhoto({ body: { photoUrl } }, res);
  assert.equal(res.code, 401);
  await controller.updateMyPhoto({ auth: { role: 'parent', userId: 'parent' }, body: { photoUrl } }, res);
  assert.equal(res.code, 403);
  const auth = { role: 'student', userId: 'signed-in-student' };
  await controller.updateMyPhoto({ auth, body: { photoUrl, userId: 'other-student' } }, res);
  assert.equal(res.code, 400);
  assert.equal(calls.length, 0);
  await controller.updateMyPhoto({ auth, params: { studentId: 'other-student' }, body: { photoUrl } }, res);
  assert.equal(res.code, 200);
  assert.deepEqual(calls, [['signed-in-student', photoUrl]]);
});

test('database write stores only the URL and scopes both student and school', async () => {
  const calls = [];
  let count = 1;
  const { studentRecordsService: service } = load('backend/src/features/student-records/student-records.service.ts', {
    '../../lib/tenant-context': { getCurrentSchoolId: () => 'school-a' },
    './student-records.repo': { studentProfileRepo: { updateMany: async args => { calls.push(args); return { count }; } } },
  });
  await service.updateMyPhoto('student-a', photoUrl);
  assert.deepEqual(JSON.parse(JSON.stringify(calls[0])), {
    where: { userId: 'student-a', schoolId: 'school-a' }, data: { photoUrl },
  });
  await service.updateMyPhoto('student-a', '');
  assert.equal(calls[1].data.photoUrl, null);
  count = 0;
  await assert.rejects(service.updateMyPhoto('missing', photoUrl), error => error.statusCode === 404);
});

test('student app reads the nested record and saves only the Cloudinary URL', async () => {
  const writes = [];
  let profile = { id: 'profile', photoUrl, rollNumber: '12', classId: 'class', status: 'active' };
  const { studentPwaApi: api } = load('src/service/student-pwa/api.ts', {
    '@/lib/api/client': { apiClient: {
      get: async endpoint => {
        assert.equal(endpoint, '/student-records/me');
        return { student: { id: 'student', fullname: 'Student', email: null, phone: '1234567' }, profile };
      },
      patch: async (endpoint, body) => { writes.push([endpoint, body]); return { photoUrl: body.photoUrl }; },
    } },
  });
  const result = await api.getMyProfile();
  assert.equal(result.photoUrl, photoUrl);
  assert.equal(result.classId, 'class');
  assert.equal(result.studentProfileId, 'profile');
  await api.updateMyPhoto(photoUrl);
  assert.equal(writes[0][0], '/student-records/me/photo');
  assert.deepEqual(Object.keys(writes[0][1]), ['photoUrl']);
  assert.equal(writes[0][1].photoUrl, photoUrl);
  profile = null;
  assert.equal((await api.getMyProfile()).studentProfileId, null);
});

function avatarHarness(onChange = async () => {}) {
  const uploads = [], errors = [];
  const jsx = (type, props) => ({ type, props });
  const { AvatarUpload } = load('src/components/ui/avatar-upload.tsx', {
    react: { useCallback: fn => fn, useRef: () => ({ current: null }) },
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'fragment' },
    sonner: { toast: { error: (...args) => errors.push(args) } },
    '@/lib/utils': { cn: () => '' },
    '@/hooks/useCloudinaryUpload': {
      isCloudinaryConfigured: true,
      useCloudinaryUpload: () => ({ upload: async (file, options) => {
        uploads.push({ file, options }); return { url: photoUrl };
      }, isUploading: false, progress: 0 }),
    },
  });
  const tree = AvatarUpload({ folder: 'school-a', onChange });
  function find(node, type) {
    if (!node || typeof node !== 'object') return;
    if (node.type === type) return node;
    return [node.props?.children].flat().map(child => find(child, type)).find(Boolean);
  }
  const input = find(tree, 'input');
  return { uploads, errors, select: async (size, type = 'image/jpeg') => {
    const target = { files: [{ name: 'photo.jpg', type, size }], value: 'photo.jpg' };
    await input.props.onChange({ target });
    assert.equal(target.value, '');
  } };
}

test('photos at or above 2 MB are rejected before Cloudinary; smaller photos save its URL', async () => {
  const saved = [];
  const h = avatarHarness(async url => saved.push(url));
  await h.select(2 * 1024 * 1024);
  await h.select(2 * 1024 * 1024 + 1);
  await h.select(100, 'application/pdf');
  assert.equal(h.uploads.length, 0);
  assert.equal(saved.length, 0);
  assert.equal(h.errors.length, 3);
  await h.select(2 * 1024 * 1024 - 1);
  assert.equal(h.uploads.length, 1);
  assert.equal(h.uploads[0].options.folder, 'school-a');
  assert.deepEqual(saved, [photoUrl]);
});

test('a failed URL save is reported instead of silently succeeding after upload', async () => {
  const h = avatarHarness(async () => { throw new Error('Could not save photo'); });
  await h.select(100);
  assert.equal(h.uploads.length, 1);
  assert.equal(h.errors.length, 1);
  assert.equal(h.errors[0][1].description, 'Could not save photo');
});
