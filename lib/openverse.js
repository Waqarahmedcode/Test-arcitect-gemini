// Free photo search through Openverse (https://openverse.org), limited to CC0 and
// public-domain images so the results can be used in products sold on marketplaces.
import { HttpError } from './canva.js';

export const OPENVERSE = 'https://api.openverse.org/v1';
export const LICENSES = ['cc0', 'pdm'];
const UA = { 'user-agent': 'Signaldesk/1.0 (digital product studio)' };
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const IMAGE_TYPES = /^image\/(jpeg|png|webp|gif)$/i;
export const MAX_IMAGE_BYTES = 4_000_000;

export async function search(q, page = 1) {
  const url = new URL(`${OPENVERSE}/images/`);
  url.search = new URLSearchParams({ q, license: LICENSES.join(','), page_size: '20', page: String(page), mature: 'false' });
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new HttpError(502, 'search_failed', `Image search failed (${res.status})`);
  const body = await res.json();
  return (body.results || [])
    .filter((r) => LICENSES.includes(String(r.license).toLowerCase()) && ID.test(r.id))
    .map((r) => ({
      id: r.id,
      title: r.title || 'Untitled',
      creator: r.creator || 'Unknown',
      license: String(r.license).toUpperCase(),
      source: r.foreign_landing_url || '',
      width: r.width || null,
      height: r.height || null,
      thumb: `/api/images/file?id=${r.id}&size=thumb`,
      full: `/api/images/file?id=${r.id}&size=full`,
    }));
}

function isPublicHttps(u) {
  try {
    const x = new URL(u);
    if (x.protocol !== 'https:') return false;
    const h = x.hostname;
    return !/^(localhost|.*\.local|.*\.internal)$/i.test(h) && !/^\d+\.\d+\.\d+\.\d+$/.test(h) && !h.includes(':');
  } catch {
    return false;
  }
}

async function readImage(res) {
  const type = (res.headers.get('content-type') || '').split(';')[0].trim();
  if (!res.ok || !IMAGE_TYPES.test(type)) throw new HttpError(502, 'image_unavailable', 'This image could not be loaded');
  if (Number(res.headers.get('content-length')) > MAX_IMAGE_BYTES) throw new HttpError(413, 'image_too_large', 'This image is too large');
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length > MAX_IMAGE_BYTES) throw new HttpError(413, 'image_too_large', 'This image is too large');
  return { bytes, type };
}

export async function image(id, size) {
  if (!ID.test(id || '')) throw new HttpError(400, 'invalid_id', 'Invalid image ID');
  if (size === 'thumb') return readImage(await fetch(`${OPENVERSE}/images/${id}/thumb/`, { headers: UA, signal: AbortSignal.timeout(10_000) }));
  const res = await fetch(`${OPENVERSE}/images/${id}/`, { headers: UA, signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new HttpError(404, 'not_found', 'Image not found');
  const meta = await res.json();
  if (!LICENSES.includes(String(meta.license).toLowerCase())) throw new HttpError(403, 'license', 'Only CC0 and public-domain images are allowed');
  if (!isPublicHttps(meta.url)) throw new HttpError(502, 'image_unavailable', 'This image could not be loaded');
  return readImage(await fetch(meta.url, { headers: UA, redirect: 'follow', signal: AbortSignal.timeout(15_000) }));
}
