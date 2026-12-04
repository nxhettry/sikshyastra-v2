// Isolated gate regression checks; no server, credentials, or database required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');

const source = fs.readFileSync(path.join(__dirname, '../src/components/shared/SchoolAccessGate.tsx'), 'utf8');
const code = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
}).outputText;
const flush = () => new Promise(setImmediate);

function harness() {
  const states = [], events = new Map(), requests = [], redirects = [];
  let cursor = 0, deps, pendingEffect, cleanup, clears = 0;
  let pathname = '/admin/accounting';
  const client = { cancelQueries() {}, clear() { clears++; } };
  const jsx = (type, props) => ({ type, props });
  const modules = {
    react: {
      useState(initial) {
        const i = cursor++;
        if (!(i in states)) states[i] = initial;
        return [states[i], value => { states[i] = typeof value === 'function' ? value(states[i]) : value; }];
      },
      useEffect(fn, next) {
        if (!deps || next.some((value, i) => value !== deps[i])) {
          deps = next;
          pendingEffect = fn;
        }
      },
    },
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'fragment' },
    'next/navigation': { usePathname: () => pathname },
    '@tanstack/react-query': { useQueryClient: () => client },
    '@/lib/maintenance': {
      MAINTENANCE_EVENT: 'maintenance',
      readSchoolStatus: () => new Promise((resolve, reject) => requests.push({ resolve, reject })),
    },
  };
  const eventTarget = {
    addEventListener(name, fn) { events.set(name, fn); },
    removeEventListener(name) { events.delete(name); },
  };
  const exports = {};
  vm.runInNewContext(code, {
    exports, require: name => modules[name],
    window: { ...eventTarget, setInterval() {}, clearInterval() {}, location: { replace: url => redirects.push(url) } },
    document: { ...eventTarget, visibilityState: 'visible' },
  });
  const child = { year: 3, fileName: 'outstanding-balance-template.xlsx' };
  function render() {
    cursor = 0;
    const tree = exports.SchoolAccessGate({ children: child });
    if (pendingEffect) {
      cleanup?.();
      cleanup = pendingEffect();
      pendingEffect = null;
    }
    return { wrapper: tree.props.children[0], notice: tree.props.children[1] };
  }
  async function reply(status) {
    const request = requests.shift();
    if (status === 'network') request.reject(new Error('ERR_CONNECTION_CLOSED'));
    else request.resolve(status);
    await flush();
    return render();
  }
  return { child, render, reply, redirects, emit: name => events.get(name)(), navigate: value => { pathname = value; }, get clears() { return clears; } };
}

test('file-picker focus and visibility checks retain the approved page', async () => {
  const h = harness();
  assert.equal(h.render().wrapper.props.children, null);
  await h.reply('available');
  for (const event of ['focus', 'visibilitychange', 'online']) {
    h.emit(event);
    const { wrapper } = h.render();
    assert.equal(wrapper.props.children, h.child);
    assert.equal(wrapper.props.hidden, false);
    await h.reply('available');
  }
});

test('connection failure blocks interaction, retains page/cache, and retries without reload', async () => {
  const h = harness(); h.render(); await h.reply('available');
  h.emit('focus');
  const failed = await h.reply('network');
  assert.equal(failed.wrapper.props.children, h.child);
  assert.equal(failed.wrapper.props.hidden, true);
  assert.equal(failed.wrapper.props.inert, true);
  assert.equal(h.clears, 0);
  const button = failed.notice.props.children.props.children[1].props.children[1];
  button.props.onClick();
  assert.equal(h.render().wrapper.props.hidden, true);
  const recovered = await h.reply('available');
  assert.equal(recovered.wrapper.props.children, h.child);
  assert.equal(recovered.wrapper.props.hidden, false);
  assert.equal(h.redirects.length, 0);
});

test('offline invalidates an in-flight check and recovery retains the page', async () => {
  const h = harness(); h.render(); await h.reply('available');
  h.emit('focus'); h.emit('offline');
  assert.equal((await h.reply('available')).wrapper.props.hidden, true);
  assert.equal(h.render().wrapper.props.children, h.child);
  h.emit('online');
  assert.equal((await h.reply('available')).wrapper.props.hidden, false);
});

test('initial failures and navigation do not expose unverified routes', async () => {
  const h = harness(); h.render();
  assert.equal((await h.reply('network')).wrapper.props.children, null);
  h.emit('focus'); await h.reply('available');
  h.navigate('/admin/students');
  assert.equal(h.render().wrapper.props.children, null);
  assert.equal((await h.reply('network')).wrapper.props.children, null);
});

test('confirmed denial removes children and clears cached data', async () => {
  for (const [status, destination] of [['maintenance', '/maintenance'], ['unauthenticated', '/login']]) {
    const h = harness(); h.render(); await h.reply('available');
    h.emit('focus');
    assert.equal((await h.reply(status)).wrapper.props.children, null);
    assert.equal(h.redirects.at(-1), destination);
    assert.equal(h.clears, 1);
  }
});

test('maintenance event supersedes pending requests', async () => {
  const h = harness(); h.render(); await h.reply('available');
  h.emit('focus'); h.emit('maintenance');
  assert.equal((await h.reply('available')).wrapper.props.children, null);
  assert.equal(h.redirects.at(-1), '/maintenance');
});
