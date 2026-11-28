import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

process.env.CANVA_CLIENT_ID = 'client-123';
const ret = await import('../api/canva/return.js');

const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256', use: 'sig' };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function sign(payload, kid = 'k1', key = privateKey) {
  const head = b64({ alg: 'RS256', kid, typ: 'JWT' }), body = b64(payload);
  return `${head}.${body}.${crypto.sign('RSA-SHA256', Buffer.from(`${head}.${body}`), key).toString('base64url')}`;
}
const realFetch = globalThis.fetch;
beforeEach(() => {
  globalThis.fetch = async (url) => {
    assert.equal(String(url), 'https://api.canva.com/rest/v1/connect/keys');
    return new Response(JSON.stringify({ keys: [jwk] }), { headers: { 'content-type': 'application/json' } });
  };
});
afterEach(() => { globalThis.fetch = realFetch; });
const go = (jwt) => ret.GET(new Request('https://app.example/api/canva/return?correlation_jwt=' + encodeURIComponent(jwt)));

test('a valid return token sends the user back with the design and product', async () => {
  const exp = Math.floor(Date.now() / 1000) + 600;
  const res = await go(sign({ design_id: 'DAF123', correlation_state: 'prod_42', aud: 'client-123', exp }));
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/?canva=returned&design=DAF123&ref=prod_42');
});

test('forged, expired or foreign tokens are rejected', async () => {
  const exp = Math.floor(Date.now() / 1000) + 600;
  const other = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
  for (const jwt of [
    sign({ design_id: 'D1', exp }, 'k1', other),
    sign({ design_id: 'D1', exp: 1000 }),
    sign({ design_id: 'D1', exp, aud: 'someone-else' }),
    sign({ design_id: 'D1', exp }, 'missing-key'),
    'not.a.jwt',
  ]) {
    const res = await go(jwt);
    assert.match(res.headers.get('location'), /^\/\?canva=error/, jwt.slice(0, 20));
  }
});
