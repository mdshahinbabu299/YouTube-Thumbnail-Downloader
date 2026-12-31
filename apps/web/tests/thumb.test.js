import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleThumbRequest } from '../functions/api/thumb.js';

const req = (qs, method = 'GET') => new Request(`http://localhost/api/thumb${qs}`, { method });

test('rejects missing params with 400', async () => {
  assert.equal((await handleThumbRequest(req(''))).status, 400);
});

test('rejects bad id with 400', async () => {
  assert.equal((await handleThumbRequest(req('?id=short&q=hqdefault'))).status, 400);
  assert.equal((await handleThumbRequest(req('?id=../../etc/pa&q=hqdefault'))).status, 400);
});

test('rejects size outside whitelist with 400 (no open proxy)', async () => {
  assert.equal((await handleThumbRequest(req('?id=dQw4w9WgXcQ&q=default'))).status, 400);
  assert.equal((await handleThumbRequest(req('?id=dQw4w9WgXcQ&q=https://evil.com'))).status, 400);
});

test('rejects POST with 405', async () => {
  assert.equal((await handleThumbRequest(req('?id=dQw4w9WgXcQ&q=hqdefault', 'POST'))).status, 405);
});

test('blocked ids return 451', async () => {
  const res = await handleThumbRequest(req('?id=dQw4w9WgXcQ&q=hqdefault'), { BLOCKED_IDS: 'aaaaaaaaaaa, dQw4w9WgXcQ' });
  assert.equal(res.status, 451);
});

test('valid request builds a whitelisted upstream URL and attachment headers', async () => {
  const realFetch = globalThis.fetch;
  let calledWith = '';
  globalThis.fetch = async (url) => {
    calledWith = String(url);
    return new Response(new Uint8Array([0xff, 0xd8, 0xff]), { status: 200, headers: { 'Content-Type': 'image/jpeg' } });
  };
  try {
    const res = await handleThumbRequest(req('?id=dQw4w9WgXcQ&q=maxresdefault'));
    assert.equal(calledWith, 'https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg');
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('Content-Disposition'), 'attachment; filename="dQw4w9WgXcQ-maxresdefault.jpg"');
    assert.equal(res.headers.get('Cache-Control'), 'public, max-age=86400');
    assert.equal(res.headers.get('Content-Type'), 'image/jpeg');
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('upstream 404 (missing maxres) is passed on as 404', async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('x', { status: 404, headers: { 'Content-Type': 'image/jpeg' } });
  try {
    assert.equal((await handleThumbRequest(req('?id=dQw4w9WgXcQ&q=maxresdefault'))).status, 404);
  } finally {
    globalThis.fetch = realFetch;
  }
});
