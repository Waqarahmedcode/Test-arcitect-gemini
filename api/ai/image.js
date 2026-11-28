// Optional AI artwork provider (server-side only; keys never reach the browser).
// GET  /api/ai/image            → { available, provider }
// POST /api/ai/image {prompt, transparent} → { ok, image: "data:image/png;base64,…" }
// Uses OPENAI_API_KEY (gpt-image-1) or GEMINI_API_KEY when set. Without keys the
// app keeps working with its curated generators.
import { HttpError, errorResponse, json } from '../../lib/canva.js';
import { assertSameOrigin, readBody } from '../../lib/request.js';

const provider = () => (process.env.OPENAI_API_KEY ? 'openai' : process.env.GEMINI_API_KEY ? 'gemini' : null);

export function GET() {
  return json({ ok: true, available: !!provider(), provider: provider() });
}

export async function POST(request) {
  try {
    assertSameOrigin(request);
    const which = provider();
    if (!which) throw new HttpError(503, 'ai_not_configured', 'AI generation is optional and not set up. Add OPENAI_API_KEY or GEMINI_API_KEY in the Vercel project settings.');
    let input;
    try { input = JSON.parse((await readBody(request, 20_000)).toString('utf8')); } catch { throw new HttpError(400, 'invalid_json', 'Body must be JSON'); }
    const prompt = String(input.prompt || '').trim().slice(0, 4000);
    if (prompt.length < 8) throw new HttpError(400, 'missing_prompt', 'Describe the artwork you want');
    const transparent = input.transparent !== false;

    if (which === 'openai') {
      const res = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: { authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'content-type': 'application/json' },
        body: JSON.stringify({ model: process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1', prompt, size: '1024x1024', background: transparent ? 'transparent' : 'auto', n: 1 }),
        signal: AbortSignal.timeout(120_000),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new HttpError(502, 'ai_failed', body.error?.message || `Image generation failed (${res.status})`);
      const b64 = body.data?.[0]?.b64_json;
      if (!b64) throw new HttpError(502, 'ai_failed', 'No image was returned');
      return json({ ok: true, provider: which, image: `data:image/png;base64,${b64}` });
    }
    const model = process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image';
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt + (transparent ? '\nIsolated artwork on a plain white background, no text.' : '') }] }] }),
      signal: AbortSignal.timeout(120_000),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new HttpError(502, 'ai_failed', body.error?.message || `Image generation failed (${res.status})`);
    const part = body.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
    if (!part) throw new HttpError(502, 'ai_failed', 'No image was returned');
    return json({ ok: true, provider: which, image: `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`, needsCutout: transparent });
  } catch (err) {
    return errorResponse(err);
  }
}
