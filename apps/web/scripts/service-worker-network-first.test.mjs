// Executes the exact shipped service worker in a controlled ServiceWorker
// interface harness. This is a unit qualification, NOT native Android proof.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');

function fakeResponse(label, status = 200) {
  return {
    status, ok: status >= 200 && status < 300, label,
    clone() { return fakeResponse(label, status); },
  };
}
function keyOf(request) {
  const url = typeof request === 'string' ? request : request.url;
  return new URL(url, 'https://localhost').href;
}

function harness(offline = false) {
  const names = new Map();
  const listeners = new Map();
  const fetched = [];
  const logs = [];
  const responses = {
    async fetch(request) {
      const url = keyOf(request);
      fetched.push(url);
      if (offline) throw new Error('NETWORK_DISCONNECTED');
      return fakeResponse('network:' + url);
    },
  };
  const caches = {
    async open(name) {
      if (!names.has(name)) names.set(name, new Map());
      const map = names.get(name);
      return {
        async put(request, response) { map.set(keyOf(request), response); },
        async add(request) {
          const result = await responses.fetch(request);
          if (result.status !== 200) throw new Error('bad shell status');
          map.set(keyOf(request), result);
        },
      };
    },
    async match(request) {
      for (const map of names.values()) {
        if (map.has(keyOf(request))) return map.get(keyOf(request));
      }
      return undefined;
    },
    async keys() { return [...names.keys()]; },
    async delete(name) { return names.delete(name); },
  };
  const self = {
    location: { origin: 'https://localhost' },
    clients: { claim: async () => true },
    skipWaiting() {},
    addEventListener(name, fn) { listeners.set(name, fn); },
  };
  vm.runInNewContext(source, {
    self, caches, fetch: responses.fetch, URL, console: {
      warn(...args) { logs.push(args.map(String).join(' ')); },
      error(...args) { logs.push(args.map(String).join(' ')); },
    },
  }, { filename: 'apps/web/public/sw.js' });
  function dispatch(kind, request) {
    const promises = [];
    const event = {
      request,
      waitUntil(promise) { promises.push(Promise.resolve(promise)); },
      respondWith(promise) { this.response = Promise.resolve(promise); },
    };
    const listener = listeners.get(kind);
    assert.equal(typeof listener, 'function', 'real SW listener missing: ' + kind);
    listener(event);
    return { event, async settle() { await Promise.all(promises); } };
  }
  return { names, caches, fetched, logs, dispatch, responses };
}

function request(path, destination = 'document', mode = 'navigate') {
  return { url: keyOf(path), method: 'GET', destination, mode };
}

test('network wins over a stale cached home page at the same origin', async () => {
  const h = harness();
  const cache = await h.caches.open('kai-jax-shell-v2');
  await cache.put('/', fakeResponse('stale frontend'));
  const a = h.dispatch('fetch', request('/'));
  const response = await a.event.response;
  await a.settle();
  assert.equal(response.label, 'network:https://localhost/');
  assert.deepEqual(h.fetched, ['https://localhost/']);
  assert.equal((await h.caches.match('/')).label, 'stale frontend',
    'prior cache remains until scoped activation; a live request must NOT use it');
  const refreshed = h.names.get('kai-jax-shell-v3');
  assert.equal(refreshed.get(keyOf('/')).label, 'network:https://localhost/',
    'current version must cache the verified network response');
});

test('offline navigation uses explicitly logged cached document fallback', async () => {
  const h = harness(true);
  const cache = await h.caches.open('kai-jax-shell-v3');
  await cache.put('/index.html', fakeResponse('offline shell'));
  const a = h.dispatch('fetch', request('/nonexistent-route'));
  const response = await a.event.response;
  assert.equal(response.label, 'offline shell');
  assert(h.logs.some(s => s.includes('Offline document shell fallback')));
});

test('models are bypassed and never copied into Service Worker cache', async () => {
  const h = harness();
  const a = h.dispatch('fetch', request('/models/BORYN.glb', '', 'cors'));
  assert.equal(a.event.response, undefined, 'native model should bypass SW entirely');
  assert.equal(h.fetched.length, 0);
  assert.equal(h.names.size, 0);
});

test('activation removes only older shell versions, not unrelated storage', async () => {
  const h = harness();
  for (const name of ['kai-jax-shell-v1', 'kai-jax-shell-v2',
                      'kai-jax-shell-v3', 'kai-jax-offline-v1',
                      'other-app-saved-game']) {
    await h.caches.open(name);
  }
  const a = h.dispatch('activate');
  await a.settle();
  assert.deepEqual([...h.names.keys()].sort(), [
    'kai-jax-offline-v1', 'kai-jax-shell-v3', 'other-app-saved-game',
  ].sort());
});

test('requests to foreign origin are not intercepted', () => {
  const h = harness();
  const a = h.dispatch('fetch', {
    url: 'https://example.invalid/stats', method: 'GET', destination: 'script',
  });
  assert.equal(a.event.response, undefined);
  assert.deepEqual(h.fetched, []);
});
