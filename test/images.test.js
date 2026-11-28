import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

const search = await import('../api/images/search.js');
const file = await import('../api/images/file.js');
const ID = '1b2c3d4e-0000-4000-8000-123456789abc';

let calls, routes;
const realFetch = globalThis.fetch;
beforeEach(() => {
  calls = []; routes = [];
  globalThis.fetch = async (url) => {
    url = String(url); calls.push(url);
    const r = routes.find((x) => x.match(url));
    if (!r) throw new Error('Unexpected fetch ' + url);
    return r.reply(url);
  };
});
afterEach(() => { globalThis.fetch = realFetch; });
const jsonRes = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'content-type': 'application/json' } });
const imgRes = (bytes, type = 'image/jpeg') => new Response(bytes, { headers: { 'content-type': type } });
const req = (p) => new Request('https://app.example' + p);

test('search asks Openverse for CC0/public-domain images only and maps results', async () => {
  routes.push({ match: (u) => u.startsWith('https://api.openverse.org/v1/images/?'), reply: (u) => {
    const q = new URL(u).searchParams;
    assert.equal(q.get('license'), 'cc0,pdm');
    assert.equal(q.get('q'), 'coffee shop');
    return jsonRes({ results: [
      { id: ID, title: 'Latte', creator: 'Ana', license: 'cc0', width: 1200, height: 800, foreign_landing_url: 'https://example.org/latte' },
      { id: '2b2c3d4e-0000-4000-8000-123456789abc', title: 'BY image', license: 'by' },
    ] });
  } });
  const body = await (await search.GET(req('/api/images/search?q=coffee%20shop'))).json();
  assert.equal(body.results.length, 1);
  assert.deepEqual(body.results[0], { id: ID, title: 'Latte', creator: 'Ana', license: 'CC0', source: 'https://example.org/latte', width: 1200, height: 800,
    thumb: `/api/images/file?id=${ID}&size=thumb`, full: `/api/images/file?id=${ID}&size=full` });
});

test('search requires a query', async () => {
  assert.equal((await search.GET(req('/api/images/search?q='))).status, 400);
});

test('file proxies the full image after checking the licence', async () => {
  routes.push({ match: (u) => u === `https://api.openverse.org/v1/images/${ID}/`, reply: () => jsonRes({ license: 'pdm', url: 'https://images.example.org/latte.jpg' }) });
  routes.push({ match: (u) => u === 'https://images.example.org/latte.jpg', reply: () => imgRes(Buffer.from([1, 2, 3])) });
  const res = await file.GET(req(`/api/images/file?id=${ID}&size=full`));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'image/jpeg');
  assert.deepEqual([...new Uint8Array(await res.arrayBuffer())], [1, 2, 3]);
});

test('file refuses bad ids, non-free licences, private hosts and non-images', async () => {
  assert.equal((await file.GET(req('/api/images/file?id=../../etc'))).status, 400);
  routes.push({ match: (u) => u === `https://api.openverse.org/v1/images/${ID}/`, reply: () => jsonRes({ license: 'by-nc', url: 'https://images.example.org/a.jpg' }) });
  assert.equal((await file.GET(req(`/api/images/file?id=${ID}`))).status, 403);
  routes.length = 0;
  routes.push({ match: (u) => u === `https://api.openverse.org/v1/images/${ID}/`, reply: () => jsonRes({ license: 'cc0', url: 'https://10.0.0.5/a.jpg' }) });
  assert.equal((await file.GET(req(`/api/images/file?id=${ID}`))).status, 502);
  routes.length = 0;
  routes.push({ match: (u) => u.endsWith('/thumb/'), reply: () => new Response('<html>', { headers: { 'content-type': 'text/html' } }) });
  assert.equal((await file.GET(req(`/api/images/file?id=${ID}&size=thumb`))).status, 502);
});
