// GET /api/images/file?id=…&size=thumb|full — proxies an Openverse image so the
// browser can draw and export it (same origin, no CORS issues).
import { errorResponse } from '../../lib/canva.js';
import { image } from '../../lib/openverse.js';

export async function GET(request) {
  try {
    const p = new URL(request.url).searchParams;
    const { bytes, type } = await image(p.get('id'), p.get('size') === 'thumb' ? 'thumb' : 'full');
    return new Response(bytes, { headers: { 'content-type': type, 'cache-control': 'public, max-age=86400', 'x-content-type-options': 'nosniff' } });
  } catch (err) {
    return errorResponse(err);
  }
}
