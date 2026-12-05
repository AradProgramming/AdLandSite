'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const handlers = new Map();
const self = {
  location: {
    origin: 'https://aradprogramming.github.io',
    href: 'https://aradprogramming.github.io/AdLandSite/sw.js',
  },
  addEventListener(type, handler) { handlers.set(type, handler); },
};
let offlineLookups = 0;
let cacheNavigation = false;
const caches = {
  async open() {
    return {
      async match(key) {
        if (typeof key === 'string' && key === '/AdLandSite/offline.html') {
          offlineLookups += 1;
          return new Response('ADLAND_OFFLINE_FALLBACK', { status: 200 });
        }
        if (cacheNavigation && key && key.url === 'https://aradprogramming.github.io/AdLandSite/nexus/') {
          return new Response('CACHED_PRODUCT_PAGE', { status: 200 });
        }
        return null;
      },
      async put() {},
    };
  },
};
const context = {
  self, caches, URL, Response, Promise,
  fetch: async () => { throw new Error('simulated offline network'); },
};
vm.runInNewContext(source, context, { filename: 'sw.js' });

function navigationEvent(url) {
  const event = {
    request: { method: 'GET', url, mode: 'navigate' },
    responsePromise: null,
    respondWith(promise) { this.responsePromise = promise; },
  };
  handlers.get('fetch')(event);
  return event.responsePromise;
}

async function run() {
  assert.ok(handlers.has('fetch'), 'service worker fetch handler is registered');

  cacheNavigation = false;
  const offline = await navigationEvent('https://aradprogramming.github.io/AdLandSite/not-cached-route/');
  assert.ok(offline, 'uncached navigation receives a response promise');
  assert.equal(offline.status, 200);
  assert.equal(await offline.text(), 'ADLAND_OFFLINE_FALLBACK');
  assert.equal(offlineLookups, 1, 'offline.html is requested once');

  cacheNavigation = true;
  const cached = await navigationEvent('https://aradprogramming.github.io/AdLandSite/nexus/');
  assert.ok(cached, 'previously cached route receives a response promise');
  assert.equal(cached.status, 200);
  assert.equal(await cached.text(), 'CACHED_PRODUCT_PAGE');
  assert.equal(offlineLookups, 1, 'cached routes do not fall through to the offline page');

  console.log('SERVICE WORKER OFFLINE TEST PASSED — cached navigation is preserved and uncached routes receive offline.html.');
}
run().catch(error => { console.error(error); process.exitCode = 1; });
