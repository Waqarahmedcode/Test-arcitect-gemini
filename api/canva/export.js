// POST /api/canva/export   body: {"designId": "...", "format": "png" | "jpg" | "pdf"}
// Exports a Canva design and returns temporary download URLs.
import { HttpError, canva, errorResponse, json, pollJob, session } from '../../lib/canva.js';
import { assertSameOrigin, readBody } from '../../lib/request.js';

const FORMATS = {
  png: { type: 'png' },
  jpg: { type: 'jpg', quality: 90 },
  pdf: { type: 'pdf' },
};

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
    const format = FORMATS[input.format || 'png'];
    if (!format) throw new HttpError(400, 'invalid_format', 'Format must be png, jpg or pdf');

    const { token, setCookies } = await session(request);
    const created = await canva(token, '/exports', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ design_id: designId, format }),
    });
    const job = created.job.status === 'success' ? created.job : await pollJob(token, `/exports/${created.job.id}`);
    return json({ ok: true, urls: job.urls || [] }, 200, setCookies);
  } catch (err) {
    return errorResponse(err);
  }
}
