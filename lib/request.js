import { HttpError } from './canva.js';

// Reject cross-site requests to state-changing endpoints.
export function assertSameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return; // same-origin fetches from older browsers, and server-side tools
  if (origin !== new URL(request.url).origin) throw new HttpError(403, 'bad_origin', 'Cross-site request blocked');
}

// Read the request body, refusing anything larger than `limit` bytes.
export async function readBody(request, limit) {
  const declared = Number(request.headers.get('content-length'));
  if (declared > limit) throw new HttpError(413, 'too_large', `Body is larger than ${limit} bytes`);
  const chunks = [];
  let size = 0;
  if (request.body) {
    for await (const chunk of request.body) {
      size += chunk.length;
      if (size > limit) throw new HttpError(413, 'too_large', `Body is larger than ${limit} bytes`);
      chunks.push(chunk);
    }
  }
  if (!size) throw new HttpError(400, 'empty_body', 'Request body is empty');
  return Buffer.concat(chunks);
}
