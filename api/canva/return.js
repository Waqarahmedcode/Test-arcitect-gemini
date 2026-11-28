// GET /api/canva/return?correlation_jwt=…
// Canva "Return navigation": when the user clicks the return button in the Canva
// editor, Canva redirects here with a signed JWT naming the edited design and the
// correlation_state we attached to the edit link. We verify the signature with
// Canva's public keys, then send the user back into the app to pull the edits.
import crypto from 'node:crypto';
import { CANVA_API, redirect } from '../../lib/canva.js';

let keyCache = { at: 0, keys: [] };
async function publicKeys(force = false) {
  if (!force && Date.now() - keyCache.at < 3600_000 && keyCache.keys.length) return keyCache.keys;
  const res = await fetch(`${CANVA_API}/connect/keys`, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error('Could not load Canva signing keys');
  const body = await res.json();
  keyCache = { at: Date.now(), keys: body.keys || [] };
  return keyCache.keys;
}

const b64json = (s) => JSON.parse(Buffer.from(s, 'base64url').toString('utf8'));

export async function verifyCorrelationJwt(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new Error('Malformed token');
  let header, payload;
  try { header = b64json(parts[0]); payload = b64json(parts[1]); } catch { throw new Error('Malformed token'); }
  const algs = { RS256: ['RSA-SHA256', undefined], ES256: ['SHA256', 'ieee-p1363'] };
  if (!algs[header.alg]) throw new Error('Unsupported token algorithm');
  let jwk = (await publicKeys()).find((k) => k.kid === header.kid);
  if (!jwk) jwk = (await publicKeys(true)).find((k) => k.kid === header.kid);
  if (!jwk) throw new Error('Unknown signing key');
  const [alg, dsaEncoding] = algs[header.alg];
  const key = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  const ok = crypto.verify(alg, Buffer.from(`${parts[0]}.${parts[1]}`), dsaEncoding ? { key, dsaEncoding } : key, Buffer.from(parts[2], 'base64url'));
  if (!ok) throw new Error('Invalid token signature');
  const now = Math.floor(Date.now() / 1000);
  if (payload.exp && payload.exp < now - 60) throw new Error('Token expired');
  if (process.env.CANVA_CLIENT_ID && payload.aud && payload.aud !== process.env.CANVA_CLIENT_ID) throw new Error('Token was issued for another integration');
  return payload;
}

export async function GET(request) {
  const jwt = new URL(request.url).searchParams.get('correlation_jwt');
  try {
    const payload = await verifyCorrelationJwt(jwt);
    const design = String(payload.design_id || '');
    if (!/^[a-zA-Z0-9_-]{1,50}$/.test(design)) throw new Error('Missing design');
    const ref = String(payload.correlation_state || '').slice(0, 100);
    return redirect(`/?canva=returned&design=${encodeURIComponent(design)}&ref=${encodeURIComponent(ref)}`);
  } catch (err) {
    return redirect(`/?canva=error&reason=${encodeURIComponent('Could not verify the return from Canva: ' + err.message)}`);
  }
}
