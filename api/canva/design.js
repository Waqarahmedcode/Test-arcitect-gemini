// POST /api/canva/design?title=…&width=…&height=…   body: PNG bytes
// Uploads the image to the user's Canva library, then creates a new design
// of the same size containing it, and returns the design's edit link.
import { HttpError, canva, errorResponse, json, pollJob, session } from '../../lib/canva.js';
import { assertSameOrigin, readBody } from '../../lib/request.js';

const MAX_BYTES = 4_400_000; // Vercel Functions accept request bodies up to 4.5 MB
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function dimension(value, name) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 40 || n > 8000) {
    throw new HttpError(400, 'invalid_size', `${name} must be a whole number between 40 and 8000`);
  }
  return n;
}

export async function POST(request) {
  try {
    assertSameOrigin(request);
    const q = new URL(request.url).searchParams;
    const title = (q.get('title') || 'Signaldesk design').trim().slice(0, 255) || 'Signaldesk design';
    const width = dimension(q.get('width'), 'width');
    const height = dimension(q.get('height'), 'height');

    const png = await readBody(request, MAX_BYTES);
    if (!png.subarray(0, 8).equals(PNG_SIGNATURE)) throw new HttpError(415, 'invalid_image', 'Body must be a PNG image');

    const { token, setCookies } = await session(request);

    const name = Buffer.from(title.slice(0, 50), 'utf8').toString('base64');
    const upload = await canva(token, '/asset-uploads', {
      method: 'POST',
      headers: {
        'content-type': 'application/octet-stream',
        'asset-upload-metadata': JSON.stringify({ name_base64: name }),
      },
      body: png,
    });
    const job = upload.job.status === 'success' ? upload.job : await pollJob(token, `/asset-uploads/${upload.job.id}`);
    const assetId = job.asset?.id;
    if (!assetId) throw new HttpError(502, 'upload_failed', 'Canva did not return an asset ID');

    const { design } = await canva(token, '/designs', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        type: 'type_and_asset',
        design_type: { type: 'custom', width, height },
        asset_id: assetId,
        title,
      }),
    });

    return json(
      {
        ok: true,
        design: {
          id: design.id,
          title: design.title,
          editUrl: design.urls?.edit_url,
          viewUrl: design.urls?.view_url,
          thumbnail: design.thumbnail?.url,
        },
        assetId,
      },
      200,
      setCookies,
    );
  } catch (err) {
    return errorResponse(err);
  }
}
