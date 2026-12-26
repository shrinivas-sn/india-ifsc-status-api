'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createApp } = require('../src/app');

function startServer(options = {}) {
  const { app } = createApp({ quiet: true, ...options });
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${port}`,
        close: () => new Promise((r) => server.close(r)),
      });
    });
  });
}

test('health and root return 200 with CORS headers and health is no-store', async () => {
  const srv = await startServer({ rateLimit: false });
  try {
    const health = await fetch(`${srv.baseUrl}/health`, { headers: { Accept: 'application/json' } });
    assert.equal(health.status, 200);
    assert.equal(health.headers.get('access-control-allow-origin'), '*');
    assert.equal(health.headers.get('cache-control'), 'no-store');
    const body = await health.json();
    assert.equal(body.success, true);
    assert.equal(body.data.status, 'operational');

    const root = await fetch(`${srv.baseUrl}/`, { headers: { Accept: 'application/json' } });
    assert.equal(root.status, 200);
    assert.equal(root.headers.get('access-control-allow-origin'), '*');
  } finally {
    await srv.close();
  }
});

test('listed, replaced, and no_longer_listed statuses answer with note and cache headers', async () => {
  const srv = await startServer({ rateLimit: false });
  try {
    // Replaced + lowercase input
    const replaced = await fetch(`${srv.baseUrl}/v1/ifsc/corp0000208`);
    assert.equal(replaced.status, 200);
    assert.match(replaced.headers.get('cache-control') || '', /s-maxage=86400/);
    const repJson = await replaced.json();
    assert.equal(repJson.success, true);
    assert.equal(repJson.data.ifsc, 'CORP0000208');
    assert.equal(repJson.data.status, 'replaced');
    assert.equal(repJson.data.replaced_by, 'UBIN0902080');
    assert.equal(repJson.data.note, "Confirm with the payee's bank before sending money.");

    // Listed (target of CORP0000208)
    const listed = await fetch(`${srv.baseUrl}/v1/ifsc/PUNB0168510`);
    assert.equal(listed.status, 200);
    const listJson = await listed.json();
    assert.equal(listJson.data.status, 'listed');
    assert.equal(listJson.data.note, "Confirm with the payee's bank before sending money.");

    // No longer listed
    const gone = await fetch(`${srv.baseUrl}/v1/ifsc/SGBA0000123`);
    assert.equal(gone.status, 200);
    const goneJson = await gone.json();
    assert.equal(goneJson.data.status, 'no_longer_listed');
    assert.equal(goneJson.data.replaced_by, null);
    assert.ok(goneJson.data.last_seen);
  } finally {
    await srv.close();
  }
});

test('bad IFSC returns 400 INVALID_IFSC and never-seen IFSC returns 404 UNKNOWN_IFSC without caching', async () => {
  const srv = await startServer({ rateLimit: false });
  try {
    const bad = await fetch(`${srv.baseUrl}/v1/ifsc/NOTANIFSC`);
    assert.equal(bad.status, 400);
    assert.equal(bad.headers.get('cache-control'), 'no-store');
    const badJson = await bad.json();
    assert.equal(badJson.success, false);
    assert.equal(badJson.error.code, 'INVALID_IFSC');

    const missing = await fetch(`${srv.baseUrl}/v1/ifsc`);
    assert.equal(missing.status, 400);
    assert.equal(missing.headers.get('cache-control'), 'no-store');

    const unknown = await fetch(`${srv.baseUrl}/v1/ifsc/ZZZZ0999999`);
    assert.equal(unknown.status, 404);
    assert.equal(unknown.headers.get('cache-control'), 'no-store');
    const unkJson = await unknown.json();
    assert.equal(unkJson.success, false);
    assert.equal(unkJson.error.code, 'UNKNOWN_IFSC');
    assert.match(unkJson.error.message, /Not in the releases or merger sheets checked/);
    assert.match(unkJson.error.message, /does not mean the code is invalid/);
  } finally {
    await srv.close();
  }
});

test('mergers and meta routes return 200 with expected shapes', async () => {
  const srv = await startServer({ rateLimit: false });
  try {
    const m = await fetch(`${srv.baseUrl}/v1/mergers`);
    assert.equal(m.status, 200);
    const mJson = await m.json();
    assert.equal(mJson.success, true);
    assert.equal(mJson.data.length, 6);
    assert.equal(mJson.meta.note, "Confirm with the payee's bank before sending money.");

    const meta = await fetch(`${srv.baseUrl}/v1/meta`);
    assert.equal(meta.status, 200);
    const metaJson = await meta.json();
    assert.equal(metaJson.success, true);
    assert.equal(metaJson.data.counts.sheet_pairs, 14446);
  } finally {
    await srv.close();
  }
});

test('rate limiter returns 429 JSON with no-store when limit exceeded', async () => {
  const srv = await startServer({ rateLimit: true, rateLimitMax: 2 });
  try {
    assert.equal((await fetch(`${srv.baseUrl}/v1/meta`)).status, 200);
    assert.equal((await fetch(`${srv.baseUrl}/v1/meta`)).status, 200);
    const limited = await fetch(`${srv.baseUrl}/v1/meta`);
    assert.equal(limited.status, 429);
    assert.equal(limited.headers.get('cache-control'), 'no-store');
    const json = await limited.json();
    assert.equal(json.error.code, 'RATE_LIMITED');
  } finally {
    await srv.close();
  }
});
