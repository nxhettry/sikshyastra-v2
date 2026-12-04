const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');

function harness({ cloud = ' test-cloud ', preset = ' test-preset ', failure } = {}) {
  const calls = [], states = [];
  const source = fs.readFileSync(path.join(__dirname, '../src/hooks/useCloudinaryUpload.ts'), 'utf8');
  const code = ts.transpileModule(source, {
    fileName: 'useCloudinaryUpload.ts',
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const modules = {
    react: {
      useCallback: fn => fn,
      useRef: initial => ({ current: initial }),
      useState: initial => [initial, value => states.push(value)],
    },
    axios: { default: {
      isAxiosError: error => Boolean(error.isAxiosError),
      post: async (...args) => {
        calls.push(args);
        if (failure) throw failure;
        return { data: { secure_url: 'https://res.cloudinary.com/test-cloud/image/upload/photo.jpg', bytes: 3 } };
      },
    } },
  };
  const exports = {};
  vm.runInNewContext(code, {
    exports, FormData, Error,
    require: name => modules[name],
    process: { env: { NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: cloud, NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET: preset } },
  });
  return { ...exports.useCloudinaryUpload(), calls, states };
}

const file = () => new File(['abc'], 'photo.jpg', { type: 'image/jpeg' });

test('browser upload sends the file and unsigned preset without API credentials', async () => {
  const h = harness();
  const result = await h.upload(file(), { folder: 'school-a' });
  const [url, body] = h.calls[0];
  assert.equal(url, 'https://api.cloudinary.com/v1_1/test-cloud/image/upload');
  assert.equal(body.get('upload_preset'), 'test-preset');
  assert.equal(body.get('folder'), 'school-a');
  assert.equal(body.get('file').name, 'photo.jpg');
  assert.deepEqual([...body.keys()].sort(), ['file', 'folder', 'upload_preset']);
  assert.equal(result.url, 'https://res.cloudinary.com/test-cloud/image/upload/photo.jpg');
});

test('Cloudinary rejection is surfaced and uploading state is reset', async () => {
  const h = harness({ failure: {
    isAxiosError: true, response: { data: { error: { message: 'Unknown API key ' } } },
  } });
  await assert.rejects(h.upload(file()), /Unknown API key/);
  assert.deepEqual(h.states.slice(-2), [false, 0]);
});

test('blank configuration prevents a request', async () => {
  const h = harness({ preset: '   ' });
  assert.equal(h.isConfigured, false);
  await assert.rejects(h.upload(file()), /not configured/);
  assert.equal(h.calls.length, 0);
});
