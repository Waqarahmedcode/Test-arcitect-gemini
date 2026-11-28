// Shared helpers for the Canva Connect integration.
// Tokens never reach the browser: they live in encrypted, HttpOnly cookies
// scoped to /api/canva, and every Canva API call is made from the server.
import crypto from 'node:crypto';

export const CANVA_AUTHORIZE_URL = 'https://www.canva.com/api/oauth/authorize';
export const CANVA_API = 'https://api.canva.com/rest/v1';
// Only the scopes Signaldesk uses. Each one must also be enabled on the
// integration in the Canva Developer Portal, or Canva rejects the login.
//   asset:write / asset:read      upload the PNG and poll the upload job
//   design:content:write          create the design from the asset
//   design:content:read           export the design back
export const SCOPES = ['asset:read', 'asset:write', 'design:content:read', 'design:content:write'];

const COOKIE_PATH = '/api/canva';
const CHUNK = 3800; // stay under the ~4096-byte per-cookie browser limit
const MAX_CHUNKS = 4;
const REFRESH_TTL = 60 * 60 * 24 * 90; // keep the refresh token cookie for 90 days

export class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function config() {
  const env = process.env;
  const missing = ['CANVA_CLIENT_ID', 'CANVA_CLIENT_SECRET', 'CANVA_REDIRECT_URI', 'SESSION_SECRET'].filter(
    (k) => !env[k],
  );
  if (missing.length) {
    throw new HttpError(500, 'not_configured', `Missing environment variables: ${missing.join(', ')}`);
  }
  if (env.SESSION_SECRET.length < 32) {
    throw new HttpError(500, 'not_configured', 'SESSION_SECRET must be at least 32 characters');
  }
  return {
    clientId: env.CANVA_CLIENT_ID,
    clientSecret: env.CANVA_CLIENT_SECRET,
    redirectUri: env.CANVA_REDIRECT_URI,
    secret: env.SESSION_SECRET,
  };
}

// ---------- encryption (AES-256-GCM) ----------

function key(secret) {
  return crypto.createHash('sha256').update(secret).digest();
}

export function seal(value, secret) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key(secret), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64url');
}

export function unseal(token, secret) {
  try {
    const buf = Buffer.from(token, 'base64url');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key(secret), buf.subarray(0, 12));
    decipher.setAuthTag(buf.subarray(12, 28));
    return JSON.parse(Buffer.concat([decipher.update(buf.subarray(28)), decipher.final()]).toString('utf8'));
  } catch {
    return null;
  }
}

// ---------- cookies ----------

export function parseCookies(request) {
  const out = {};
  for (const part of (request.headers.get('cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function cookie(name, value, maxAge) {
  return `${name}=${value}; Path=${COOKIE_PATH}; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

// Large values (Canva access tokens can be long) are split across numbered cookies.
export function setSealed(name, value, secret, maxAge) {
  const sealed = seal(value, secret);
  const parts = sealed.match(new RegExp(`.{1,${CHUNK}}`, 'g'));
  if (parts.length > MAX_CHUNKS) throw new HttpError(500, 'cookie_too_large', `${name} is too large to store`);
  const headers = parts.map((p, i) => cookie(`${name}.${i}`, p, maxAge));
  for (let i = parts.length; i < MAX_CHUNKS; i++) headers.push(cookie(`${name}.${i}`, '', 0));
  return headers;
}

export function getSealed(cookies, name, secret) {
  let joined = '';
  for (let i = 0; i < MAX_CHUNKS && cookies[`${name}.${i}`]; i++) joined += cookies[`${name}.${i}`];
  return joined ? unseal(joined, secret) : null;
}

export function clearSealed(name) {
  return Array.from({ length: MAX_CHUNKS }, (_, i) => cookie(`${name}.${i}`, '', 0));
}

// ---------- responses ----------

export function json(body, status = 200, setCookies = []) {
  const headers = new Headers({ 'content-type': 'application/json', 'cache-control': 'no-store' });
  for (const c of setCookies) headers.append('set-cookie', c);
  return new Response(JSON.stringify(body), { status, headers });
}

export function redirect(location, setCookies = []) {
  const headers = new Headers({ location, 'cache-control': 'no-store' });
  for (const c of setCookies) headers.append('set-cookie', c);
  return new Response(null, { status: 302, headers });
}

export function errorResponse(err) {
  if (err instanceof HttpError) return json({ ok: false, error: { code: err.code, message: err.message } }, err.status);
  console.error(err);
  return json({ ok: false, error: { code: 'internal_error', message: 'Unexpected server error' } }, 500);
}

// ---------- OAuth ----------

export function pkce() {
  const verifier = crypto.randomBytes(96).toString('base64url'); // 128 chars
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  return { verifier, challenge };
}

export async function tokenRequest(params, cfg) {
  const res = await fetch(`${CANVA_API}/oauth/token`, {
    method: 'POST',
    headers: {
      authorization: `Basic ${Buffer.from(`${cfg.clientId}:${cfg.clientSecret}`).toString('base64')}`,
      'content-type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams(params),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.access_token) {
    throw new HttpError(401, 'token_error', body.error_description || body.message || 'Canva token request failed');
  }
  return body;
}

export function tokenCookies(tokens, secret) {
  const expiresIn = Number(tokens.expires_in) || 14400;
  return [
    ...setSealed('cv_at', { t: tokens.access_token, exp: Date.now() + expiresIn * 1000 }, secret, expiresIn),
    ...(tokens.refresh_token ? setSealed('cv_rt', { t: tokens.refresh_token }, secret, REFRESH_TTL) : []),
  ];
}

// Returns a valid access token, refreshing it when needed.
// `setCookies` must be attached to the response so rotated tokens are saved.
export async function session(request) {
  const cfg = config();
  const cookies = parseCookies(request);
  const at = getSealed(cookies, 'cv_at', cfg.secret);
  if (at && at.exp - 60_000 > Date.now()) return { token: at.t, setCookies: [] };
  const rt = getSealed(cookies, 'cv_rt', cfg.secret);
  if (!rt) throw new HttpError(401, 'not_connected', 'Connect your Canva account first');
  try {
    const tokens = await tokenRequest({ grant_type: 'refresh_token', refresh_token: rt.t }, cfg);
    return { token: tokens.access_token, setCookies: tokenCookies(tokens, cfg.secret) };
  } catch {
    throw new HttpError(401, 'not_connected', 'Your Canva connection expired. Connect again.');
  }
}

// ---------- Canva REST ----------

export async function canva(token, path, init = {}) {
  const res = await fetch(`${CANVA_API}${path}`, {
    ...init,
    headers: { authorization: `Bearer ${token}`, ...(init.headers || {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const status = res.status === 401 ? 401 : res.status === 429 ? 429 : 502;
    throw new HttpError(status, body.code || `canva_${res.status}`, body.message || `Canva API error ${res.status}`);
  }
  return body;
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Poll an async Canva job with exponential backoff until it succeeds or fails.
export async function pollJob(token, path, { timeoutMs = 25_000, initialDelay = 500, wait = sleep } = {}) {
  let delay = initialDelay;
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const { job } = await canva(token, path);
    if (job.status === 'success') return job;
    if (job.status === 'failed') {
      throw new HttpError(502, job.error?.code || 'job_failed', job.error?.message || 'Canva job failed');
    }
    if (Date.now() + delay > deadline) {
      throw new HttpError(504, 'job_timeout', `Canva is still processing job ${job.id}. Try again shortly.`);
    }
    await wait(delay);
    delay = Math.min(delay * 2, 4000);
  }
}
