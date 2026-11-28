// POST /api/canva/import?title=…   body: PPTX bytes
// Imports a layered design into Canva with the Design Import API. Every text,
// shape and photo in the PPTX becomes a separate, editable Canva element.
import { HttpError, canva, errorResponse, json, pollJob, session } from '../../lib/canva.js';
import { assertSameOrigin, readBody } from '../../lib/request.js';

const MAX_BYTES = 4_400_000; // Vercel Functions accept request bodies up to 4.5 MB
const PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';

export async function POST(request) {
  try {
    assertSameOrigin(request);
    const q = new URL(request.url).searchParams;
    const title = (q.get('title') || 'Signaldesk design').trim().slice(0, 50) || 'Signaldesk design';

    const file = await readBody(request, MAX_BYTES);
    if (file[0] !== 0x50 || file[1] !== 0x4b) throw new HttpError(415, 'invalid_file', 'Body must be a PPTX file');

    const { token, setCookies } = await session(request);
    const created = await canva(token, '/imports', {
      method: 'POST',
      headers: {
        'content-type': 'application/octet-stream',
        'import-metadata': JSON.stringify({ title_base64: Buffer.from(title, 'utf8').toString('base64'), mime_type: PPTX }),
      },
      body: file,
    });
    if (created.job.status === 'failed') {
      throw new HttpError(502, created.job.error?.code || 'import_failed', created.job.error?.message || 'Canva could not import this design');
    }
    const job = created.job.status === 'success' ? created.job : await pollJob(token, `/imports/${created.job.id}`, { timeoutMs: 45_000 });
    const design = job.result?.designs?.[0];
    if (!design?.id) throw new HttpError(502, 'import_failed', 'Canva did not return a design');

    return json(
      {
        ok: true,
        design: {
          id: design.id,
          title: design.title || title,
          editUrl: design.urls?.edit_url,
          viewUrl: design.urls?.view_url,
          thumbnail: design.thumbnail?.url,
        },
      },
      200,
      setCookies,
    );
  } catch (err) {
    return errorResponse(err);
  }
}
