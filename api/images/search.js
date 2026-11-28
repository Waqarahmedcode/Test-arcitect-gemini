// GET /api/images/search?q=…&page=1 — CC0 / public-domain photos from Openverse
import { HttpError, errorResponse, json } from '../../lib/canva.js';
import { search } from '../../lib/openverse.js';

export async function GET(request) {
  try {
    const p = new URL(request.url).searchParams;
    const q = (p.get('q') || '').trim().slice(0, 100);
    if (!q) throw new HttpError(400, 'missing_query', 'Enter something to search for');
    const page = Math.min(Math.max(parseInt(p.get('page') || '1', 10) || 1, 1), 20);
    return json({ ok: true, results: await search(q, page) });
  } catch (err) {
    return errorResponse(err);
  }
}
