import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

process.env.CANVA_CLIENT_ID = 'client-123';
process.env.CANVA_CLIENT_SECRET = 'secret-456';
process.env.CANVA_REDIRECT_URI = 'https://app.example/api/canva/callback';
process.env.SESSION_SECRET = 'x'.repeat(40);

const lib = await import('../lib/canva.js');
const login = await import('../api/canva/login.js');
const callback = await import('../api/canva/callback.js');
const status = await import('../api/canva/status.js');
const logout = await import('../api/canva/logout.js');
const design = await import('../api/canva/design.js');
const exp = await import('../api/canva/export.js');
const imp = await import('../api/canva/import.js');

const ORIGIN = 'https://app.example';
const SECRET = process.env.SESSION_SECRET;
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64, 1)]);

// ---- fetch mock ----
let calls, routes;
const realFetch = globalThis.fetch;
beforeEach(() => {
  calls = [];
  routes = [];
  globalThis.fetch = async (url, init = {}) => {
    const call = { url: String(url), method: init.method || 'GET', headers: new Headers(init.headers), body: init.body };
    calls.push(call);
    const route = routes.find((r) => r.match(call));
    if (!route) throw new Error(`Unexpected fetch ${call.method} ${call.url}`);
    const [status, body] = route.reply(call);
    return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  };
});
afterEach(() => {
  globalThis.fetch = realFetch;
});
const on = (method, path, reply) =>
  routes.push({ match: (c) => c.method === method && c.url === `${lib.CANVA_API}${path}`, reply });

// ---- helpers ----
const cookieHeader = (setCookies) =>
  setCookies
    .map((c) => c.split(';')[0])
    .filter((c) => !c.endsWith('='))
    .join('; ');
const setCookiesOf = (res) => res.headers.getSetCookie();
const sessionCookies = (accessExpMs = Date.now() + 3600_000) =>
  cookieHeader([
    ...lib.setSealed('cv_at', { t: 'AT-1', exp: accessExpMs }, SECRET, 3600),
    ...lib.setSealed('cv_rt', { t: 'RT-1' }, SECRET, 3600),
  ]);
const req = (path, { method = 'GET', cookie, body, headers = {} } = {}) =>
  new Request(`${ORIGIN}${path}`, {
    method,
    body,
    headers: { ...(cookie ? { cookie } : {}), ...headers },
    ...(body ? { duplex: 'half' } : {}),
  });

// ---- tests ----
test('seal/unseal round-trips and rejects tampering or the wrong key', () => {
  const sealed = lib.seal({ a: 1 }, SECRET);
  assert.deepEqual(lib.unseal(sealed, SECRET), { a: 1 });
  assert.equal(lib.unseal(sealed, 'y'.repeat(40)), null);
  const flipped = sealed.slice(0, -2) + (sealed.at(-2) === 'A' ? 'B' : 'A') + sealed.at(-1);
  assert.equal(lib.unseal(flipped, SECRET), null);
});

test('large values are split across cookies and reassembled', () => {
  const big = 'T'.repeat(6000);
  const headers = lib.setSealed('cv_at', { t: big }, SECRET, 60);
  assert.ok(headers.every((h) => h.includes('HttpOnly') && h.includes('Secure') && h.includes('Path=/api/canva')));
  const parsed = lib.parseCookies(new Request(ORIGIN, { headers: { cookie: cookieHeader(headers) } }));
  assert.ok(parsed['cv_at.1'], 'second chunk should exist');
  assert.equal(lib.getSealed(parsed, 'cv_at', SECRET).t, big);
});

test('login redirects to Canva with PKCE and stores state in a cookie', () => {
  const res = login.GET();
  assert.equal(res.status, 302);
  const url = new URL(res.headers.get('location'));
  assert.equal(url.origin + url.pathname, 'https://www.canva.com/api/oauth/authorize');
  assert.equal(url.searchParams.get('client_id'), 'client-123');
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(url.searchParams.get('redirect_uri'), process.env.CANVA_REDIRECT_URI);
  assert.match(url.searchParams.get('scope'), /asset:write/);
  const pending = lib.getSealed(lib.parseCookies(req('/', { cookie: cookieHeader(setCookiesOf(res)) })), 'cv_oauth', SECRET);
  assert.equal(pending.s, url.searchParams.get('state'));
  assert.equal(pending.v.length, 128);
});

test('callback rejects a mismatched state without calling Canva', async () => {
  const res = await callback.GET(
    req('/api/canva/callback?code=abc&state=wrong', {
      cookie: cookieHeader(lib.setSealed('cv_oauth', { v: 'v', s: 'right' }, SECRET, 60)),
    }),
  );
  assert.equal(res.status, 302);
  assert.match(res.headers.get('location'), /^\/\?canva=error/);
  assert.equal(calls.length, 0);
});

test('callback forwards a denied consent as an error', async () => {
  const res = await callback.GET(req('/api/canva/callback?error=access_denied'));
  assert.match(res.headers.get('location'), /canva=error&reason=access_denied/);
});

test('callback exchanges the code and stores encrypted tokens', async () => {
  on('POST', '/oauth/token', () => [200, { access_token: 'AT-new', refresh_token: 'RT-new', expires_in: 14400 }]);
  const res = await callback.GET(
    req('/api/canva/callback?code=CODE&state=S1', {
      cookie: cookieHeader(lib.setSealed('cv_oauth', { v: 'VERIFIER', s: 'S1' }, SECRET, 60)),
    }),
  );
  assert.equal(res.headers.get('location'), '/?canva=connected');
  const [call] = calls;
  assert.equal(call.headers.get('authorization'), `Basic ${Buffer.from('client-123:secret-456').toString('base64')}`);
  const sent = new URLSearchParams(call.body);
  assert.equal(sent.get('grant_type'), 'authorization_code');
  assert.equal(sent.get('code'), 'CODE');
  assert.equal(sent.get('code_verifier'), 'VERIFIER');
  const jar = lib.parseCookies(req('/', { cookie: cookieHeader(setCookiesOf(res)) }));
  assert.equal(lib.getSealed(jar, 'cv_at', SECRET).t, 'AT-new');
  assert.equal(lib.getSealed(jar, 'cv_rt', SECRET).t, 'RT-new');
  assert.ok(!setCookiesOf(res).join().includes('AT-new'), 'tokens must not appear in plain text');
});

test('status reports not connected without cookies', async () => {
  const body = await (await status.GET(req('/api/canva/status'))).json();
  assert.deepEqual(body, { ok: true, configured: true, connected: false });
});

test('status returns the profile name for a valid session', async () => {
  on('GET', '/users/me/profile', (c) => {
    assert.equal(c.headers.get('authorization'), 'Bearer AT-1');
    return [200, { profile: { display_name: 'Shan' } }];
  });
  const body = await (await status.GET(req('/api/canva/status', { cookie: sessionCookies() }))).json();
  assert.equal(body.connected, true);
  assert.equal(body.displayName, 'Shan');
});

test('an expired access token is refreshed and the new tokens are saved', async () => {
  on('POST', '/oauth/token', (c) => {
    assert.equal(new URLSearchParams(c.body).get('refresh_token'), 'RT-1');
    return [200, { access_token: 'AT-2', refresh_token: 'RT-2', expires_in: 14400 }];
  });
  on('GET', '/users/me/profile', (c) => {
    assert.equal(c.headers.get('authorization'), 'Bearer AT-2');
    return [200, { profile: { display_name: 'Shan' } }];
  });
  const res = await status.GET(req('/api/canva/status', { cookie: sessionCookies(Date.now() - 1000) }));
  assert.equal((await res.json()).connected, true);
  const jar = lib.parseCookies(req('/', { cookie: cookieHeader(setCookiesOf(res)) }));
  assert.equal(lib.getSealed(jar, 'cv_rt', SECRET).t, 'RT-2');
});

test('design uploads the PNG, waits for the job and creates a sized design', async () => {
  let polls = 0;
  on('POST', '/asset-uploads', (c) => {
    assert.equal(c.headers.get('content-type'), 'application/octet-stream');
    const meta = JSON.parse(c.headers.get('asset-upload-metadata'));
    assert.equal(Buffer.from(meta.name_base64, 'base64').toString(), 'Brand — Social');
    assert.ok(Buffer.from(c.body).equals(PNG));
    return [200, { job: { id: 'job1', status: 'in_progress' } }];
  });
  on('GET', '/asset-uploads/job1', () =>
    ++polls < 2 ? [200, { job: { id: 'job1', status: 'in_progress' } }] : [200, { job: { id: 'job1', status: 'success', asset: { id: 'ASSET1' } } }],
  );
  on('POST', '/designs', (c) => {
    assert.deepEqual(JSON.parse(c.body), {
      type: 'type_and_asset',
      design_type: { type: 'custom', width: 1080, height: 1350 },
      asset_id: 'ASSET1',
      title: 'Brand — Social',
    });
    return [200, { design: { id: 'DES1', title: 'Brand — Social', urls: { edit_url: 'https://www.canva.com/d/edit', view_url: 'https://www.canva.com/d/view' } } }];
  });
  const res = await design.POST(
    req(`/api/canva/design?title=${encodeURIComponent('Brand — Social')}&width=1080&height=1350`, {
      method: 'POST',
      cookie: sessionCookies(),
      body: PNG,
      headers: { origin: ORIGIN, 'content-type': 'image/png' },
    }),
  );
  const body = await res.json();
  assert.equal(res.status, 200, JSON.stringify(body));
  assert.equal(body.design.id, 'DES1');
  assert.equal(body.design.editUrl, 'https://www.canva.com/d/edit');
  assert.equal(polls, 2);
});

test('design validates input before touching Canva', async () => {
  const send = (query, body, headers = {}) =>
    design.POST(req(`/api/canva/design?${query}`, { method: 'POST', cookie: sessionCookies(), body, headers }));
  assert.equal((await send('width=1080&height=1080', Buffer.from('not a png'))).status, 415);
  assert.equal((await send('width=20&height=1080', PNG)).status, 400);
  assert.equal((await send('width=1080&height=1080', PNG, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await send('width=1080&height=1080', Buffer.alloc(4_500_000))).status, 413);
  assert.equal(calls.length, 0);
});

test('design without a session returns not_connected', async () => {
  const res = await design.POST(req('/api/canva/design?width=100&height=100', { method: 'POST', body: PNG }));
  assert.equal(res.status, 401);
  assert.equal((await res.json()).error.code, 'not_connected');
});

test('a failed upload job is reported, not retried', async () => {
  on('POST', '/asset-uploads', () => [200, { job: { id: 'j', status: 'failed', error: { code: 'file_too_big', message: 'Too big' } } }]);
  on('GET', '/asset-uploads/j', () => [200, { job: { id: 'j', status: 'failed', error: { code: 'file_too_big', message: 'Too big' } } }]);
  const res = await design.POST(req('/api/canva/design?width=100&height=100', { method: 'POST', cookie: sessionCookies(), body: PNG }));
  assert.equal(res.status, 502);
  assert.equal((await res.json()).error.code, 'file_too_big');
  assert.equal(calls.filter((c) => c.url.endsWith('/designs')).length, 0);
});

test('export creates a job and returns download URLs', async () => {
  on('POST', '/exports', (c) => {
    assert.deepEqual(JSON.parse(c.body), { design_id: 'DES1', format: { type: 'png' } });
    return [200, { job: { id: 'ex1', status: 'in_progress' } }];
  });
  on('GET', '/exports/ex1', () => [200, { job: { id: 'ex1', status: 'success', urls: ['https://export.canva.com/1.png'] } }]);
  const res = await exp.POST(
    req('/api/canva/export', { method: 'POST', cookie: sessionCookies(), body: JSON.stringify({ designId: 'DES1' }) }),
  );
  assert.deepEqual(await res.json(), { ok: true, urls: ['https://export.canva.com/1.png'] });
});

test('export rejects bad design IDs and formats', async () => {
  const send = (b) => exp.POST(req('/api/canva/export', { method: 'POST', cookie: sessionCookies(), body: JSON.stringify(b) }));
  assert.equal((await send({ designId: '../x' })).status, 400);
  assert.equal((await send({ designId: 'D1', format: 'exe' })).status, 400);
});

test('logout revokes the refresh token and clears cookies', async () => {
  on('POST', '/oauth/revoke', (c) => {
    assert.equal(new URLSearchParams(c.body).get('token'), 'RT-1');
    return [200, {}];
  });
  const res = await logout.POST(req('/api/canva/logout', { method: 'POST', cookie: sessionCookies() }));
  assert.equal((await res.json()).connected, false);
  assert.ok(setCookiesOf(res).every((c) => c.includes('Max-Age=0')));
});

test('missing configuration is reported clearly', async () => {
  const saved = process.env.CANVA_CLIENT_SECRET;
  delete process.env.CANVA_CLIENT_SECRET;
  try {
    const body = await (await status.GET(req('/api/canva/status'))).json();
    assert.deepEqual(body, { ok: true, configured: false, connected: false });
    assert.equal(login.GET().status, 500);
  } finally {
    process.env.CANVA_CLIENT_SECRET = saved;
  }
});

const PPTX_BYTES = Buffer.concat([Buffer.from('PK\x03\x04', 'binary'), Buffer.alloc(200, 7)]);

test('import sends the PPTX to the design import API and returns the editable design', async () => {
  on('POST', '/imports', (c) => {
    assert.equal(c.headers.get('content-type'), 'application/octet-stream');
    const meta = JSON.parse(c.headers.get('import-metadata'));
    assert.equal(Buffer.from(meta.title_base64, 'base64').toString(), 'Form & Field — Logo');
    assert.equal(meta.mime_type, 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
    assert.ok(Buffer.from(c.body).equals(PPTX_BYTES));
    return [200, { job: { id: 'imp1', status: 'in_progress' } }];
  });
  on('GET', '/imports/imp1', () => [200, { job: { id: 'imp1', status: 'success', result: { designs: [{ id: 'DIMP', title: 'Form & Field — Logo', urls: { edit_url: 'https://www.canva.com/design/DIMP/edit' } }] } } }]);
  const res = await imp.POST(req(`/api/canva/import?title=${encodeURIComponent('Form & Field — Logo')}`, { method: 'POST', cookie: sessionCookies(), body: PPTX_BYTES, headers: { origin: ORIGIN } }));
  const body = await res.json();
  assert.equal(res.status, 200, JSON.stringify(body));
  assert.equal(body.design.id, 'DIMP');
  assert.equal(body.design.editUrl, 'https://www.canva.com/design/DIMP/edit');
});

test('import rejects non-PPTX bodies and failed jobs', async () => {
  assert.equal((await imp.POST(req('/api/canva/import', { method: 'POST', cookie: sessionCookies(), body: Buffer.from('hello') }))).status, 415);
  on('POST', '/imports', () => [200, { job: { id: 'imp2', status: 'failed', error: { code: 'invalid_file', message: 'Unsupported file' } } }]);
  const res = await imp.POST(req('/api/canva/import', { method: 'POST', cookie: sessionCookies(), body: PPTX_BYTES }));
  assert.equal(res.status, 502);
  assert.equal((await res.json()).error.code, 'invalid_file');
});

const pull = await import('../api/canva/pull.js');
test('pull exports the design as PPTX and returns the file', async () => {
  on('POST', '/exports', (c) => {
    assert.deepEqual(JSON.parse(c.body), { design_id: 'DES9', format: { type: 'pptx' } });
    return [200, { job: { id: 'ex9', status: 'success', urls: ['https://export-download.canva.com/x.pptx'] } }];
  });
  routes.push({ match: (c) => c.url === 'https://export-download.canva.com/x.pptx', reply: () => [200, { fake: 'pptx' }] });
  const res = await pull.POST(req('/api/canva/pull', { method: 'POST', cookie: sessionCookies(), body: JSON.stringify({ designId: 'DES9' }) }));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
  assert.deepEqual(JSON.parse(Buffer.from(await res.arrayBuffer()).toString()), { fake: 'pptx' });
});
test('pull validates the design id', async () => {
  const res = await pull.POST(req('/api/canva/pull', { method: 'POST', cookie: sessionCookies(), body: JSON.stringify({ designId: '../x' }) }));
  assert.equal(res.status, 400);
});
