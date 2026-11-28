import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
const ai = await import('../api/ai/image.js');
const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; delete process.env.OPENAI_API_KEY; delete process.env.GEMINI_API_KEY; });
const post = (body) => ai.POST(new Request('https://app.example/api/ai/image', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' }, duplex: 'half' }));

test('AI generation is optional: without keys it reports unavailable', async () => {
  assert.deepEqual(await ai.GET().json(), { ok: true, available: false, provider: null });
  const res = await post({ prompt: 'vintage mountain badge illustration' });
  assert.equal(res.status, 503);
  assert.equal((await res.json()).error.code, 'ai_not_configured');
});

test('with an OpenAI key the image comes back as a data URL and the key stays server-side', async () => {
  process.env.OPENAI_API_KEY = 'sk-test';
  globalThis.fetch = async (url, init) => {
    assert.equal(String(url), 'https://api.openai.com/v1/images/generations');
    assert.equal(init.headers.authorization, 'Bearer sk-test');
    assert.equal(JSON.parse(init.body).background, 'transparent');
    return new Response(JSON.stringify({ data: [{ b64_json: 'QUJD' }] }), { headers: { 'content-type': 'application/json' } });
  };
  const body = await (await post({ prompt: 'vintage mountain badge illustration' })).json();
  assert.equal(body.image, 'data:image/png;base64,QUJD');
  assert.ok(!JSON.stringify(body).includes('sk-test'));
});
