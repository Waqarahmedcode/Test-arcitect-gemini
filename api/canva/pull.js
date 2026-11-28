// POST /api/canva/pull   body: {"designId": "..."}
// Exports a Canva design as PPTX and returns the file itself, so the browser can
// turn it back into editable Signaldesk layers (text stays text, shapes stay shapes).
import { HttpError, canva, errorResponse, pollJob, session } from '../../lib/canva.js';
import { assertSameOrigin, readBody } from '../../lib/request.js';

const MAX_BYTES = 4_400_000; // Vercel Function responses are limited to 4.5 MB
const PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';

export async function POST(request) {
  try {
    assertSameOrigin(request);
    let input;
    try {
      input = JSON.parse((await readBody(request, 10_000)).toString('utf8'));
    } catch {
      throw new HttpError(400, 'invalid_json', 'Body must be JSON');
    }
    const designId = String(input.designId || '');
    if (!/^[a-zA-Z0-9_-]{1,50}$/.test(designId)) throw new HttpError(400, 'invalid_design', 'Invalid design ID');

    const { token, setCookies } = await session(request);
    const created = await canva(token, '/exports', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ design_id: designId, format: { type: 'pptx' } }),
    });
    if (created.job.status === 'failed') throw new HttpError(502, created.job.error?.code || 'export_failed', created.job.error?.message || 'Canva could not export this design');
    const job = created.job.status === 'success' ? created.job : await pollJob(token, `/exports/${created.job.id}`, { timeoutMs: 45_000 });
    const url = job.urls?.[0];
    if (!url || !/^https:\/\//i.test(url)) throw new HttpError(502, 'export_failed', 'Canva did not return a file');

    const file = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    if (!file.ok) throw new HttpError(502, 'download_failed', 'Could not download the exported design');
    if (Number(file.headers.get('content-length')) > MAX_BYTES) throw new HttpError(413, 'too_large', 'This design is too large to bring back as layers. Use Export as PNG or PDF instead.');
    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.length > MAX_BYTES) throw new HttpError(413, 'too_large', 'This design is too large to bring back as layers. Use Export as PNG or PDF instead.');

    const headers = new Headers({ 'content-type': PPTX, 'cache-control': 'no-store', 'x-page-count': String(job.urls.length) });
    for (const c of setCookies) headers.append('set-cookie', c);
    return new Response(bytes, { status: 200, headers });
  } catch (err) {
    return errorResponse(err);
  }
}
