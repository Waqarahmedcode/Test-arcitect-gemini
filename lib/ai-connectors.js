import { randomBytes, createCipheriv, createDecipheriv, hkdfSync } from 'node:crypto';
import { HttpError } from './canva.js';
import { readBody } from './request.js';

const day=86400, ttl=day*90, renewalWindow=day*30*1000;
const prefix = '__Secure-sd_ai_';
export const catalog = Object.freeze({
  gemini: Object.freeze({
    image: [{ id: 'gemini-nano-banana-3', label: 'Nano Banana 3' }, { id: 'gemini-nano-banana-2.1', label: 'Nano Banana 2.1' }, { id: 'gemini-3.1-flash-lite-image', label: 'Nano Banana 2 Lite' }, { id: 'gemini-2.5-flash-image', label: 'Gemini 2.5 Flash Image' }],
    text: [{ id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen' }, { id: 'gemini-4-neon', label: 'Gemini 4 Neon' }, { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon' }],
  }),
  openai: Object.freeze({
    image: [{ id: 'gpt-image-1', label: 'GPT Image 1' }, { id: 'gpt-image-2.6-flare', label: 'GPT Image 2.6 Flare' }],
    text: [{ id: 'gpt-5', label: 'GPT-5' }, { id: 'gpt-5-mini', label: 'GPT-5 mini' }],
  }),
});
export function assertProvider(provider) {
  if (!Object.hasOwn(catalog, provider)) throw new HttpError(400, 'unsupported_provider', 'Choose Gemini or OpenAI.');
  return provider;
}
export function assertModel(provider, purpose, model) {
  assertProvider(provider);
  if (!['image','text'].includes(purpose) || !catalog[provider][purpose].some(x => x.id === model)) {
    throw new HttpError(400, 'unsupported_model', 'Choose a supported model for this task.');
  }
  return model;
}
function secret() {
  return process.env.AI_CONNECTOR_SESSION_SECRET || process.env.SESSION_SECRET || '';
}
export function vaultReady() { return secret().length >= 32; }
function vaultKey() {
  if (!vaultReady()) throw new HttpError(503, 'vault_unavailable', 'This deployment has no encryption secret. No key was saved.');
  return Buffer.from(hkdfSync('sha256', secret(), 'signaldesk ai credential vault', 'v1', 32));
}
function aad(request, provider) { return Buffer.from(new URL(request.url).origin + '|' + provider); }
export function assertBrowserOrigin(request) {
  const url = new URL(request.url);
  if (url.protocol !== 'https:' || request.headers.get('origin') !== url.origin ||
      (request.headers.has('sec-fetch-site') && request.headers.get('sec-fetch-site') !== 'same-origin')) {
    throw new HttpError(403, 'bad_origin', 'Open Signal Desk over HTTPS to use this setting.');
  }
}
export async function input(request, limit = 12000) {
  const bytes = await readBody(request, limit);
  let data;
  try { data = JSON.parse(bytes.toString('utf8')); } catch {}
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new HttpError(400, 'invalid_json', 'Expected a JSON object.');
  return data;
}
function attrs(age) { return '; Path=/api/ai; Secure; HttpOnly; SameSite=Strict; Max-Age=' + age; }
export function clearCookie(provider) { return prefix + assertProvider(provider) + '=' + attrs(0); }
export function load(request, provider) {
  assertProvider(provider);
  if (!vaultReady()) return null;
  const values = (request.headers.get('cookie') || '').split(';').map(v=>v.trim()).filter(v=>v.startsWith(prefix+provider+'='));
  if (values.length !== 1) return null;
  try {
    const encoded = values[0].slice(prefix.length + provider.length + 1);
    const buf = Buffer.from(encoded, 'base64url');
    if (buf.length < 29 || buf.length > 2700 || buf.toString('base64url') !== encoded) return null;
    const dec = createDecipheriv('aes-256-gcm', vaultKey(), buf.subarray(0,12));
    dec.setAAD(aad(request, provider));
    dec.setAuthTag(buf.subarray(12,28));
    const value = JSON.parse(Buffer.concat([dec.update(buf.subarray(28)),dec.final()]));
    if (!Number.isSafeInteger(value.expires) || value.expires <= Date.now() || typeof value.key !== 'string') return null;
    if (![value.image,value.text].every(id=>typeof id==='string'&&/^[a-z0-9][a-z0-9_.-]{1,99}$/i.test(id))) return null;
    return value;
  } catch { return null; }
}
export function saveCookie(request, provider, data) {
  assertProvider(provider);
  const old = load(request, provider);
  const candidate = typeof data.key === 'string' ? data.key.trim() : '';
  if (candidate && !/^[A-Za-z0-9_.-]{12,512}$/.test(candidate)) throw new HttpError(400, 'invalid_key', 'Enter a key without spaces.');
  const key = candidate || old?.key;
  if (!key) throw new HttpError(400, 'missing_key', 'Paste a key to save this provider.');
  const image = assertModel(provider, 'image', data.image);
  const text = assertModel(provider, 'text', data.text);
  return seal(request,provider,{key,image,text});
}
function seal(request,provider,{key,image,text}) {
  const expires = Date.now()+ttl*1000;
  const iv = randomBytes(12);
  const enc = createCipheriv('aes-256-gcm', vaultKey(), iv);
  enc.setAAD(aad(request, provider));
  const encrypted = Buffer.concat([enc.update(JSON.stringify({key,image,text,expires})),enc.final()]);
  return prefix + provider + '=' + Buffer.concat([iv,enc.getAuthTag(),encrypted]).toString('base64url') + attrs(ttl);
}
export function renewCookie(request,provider) {
  const saved=load(request,provider);
  return saved&&saved.expires-Date.now()<=renewalWindow?seal(request,provider,saved):null;
}
export function status(request) {
  return Object.fromEntries(Object.keys(catalog).map(provider => {
    const saved = load(request, provider);
    const choice=purpose=>catalog[provider][purpose].some(m=>m.id===saved?.[purpose])?saved[purpose]:null;
    return [provider,{saved:!!saved,image:choice('image'),text:choice('text'),renewalDue:!!saved&&saved.expires-Date.now()<=renewalWindow}];
  }));
}
export function modelRequest(provider, model, key) {
  if (!['image','text'].some(p => catalog[assertProvider(provider)][p].some(m=>m.id===model))) {
    throw new HttpError(400,'unsupported_model','Choose a supported model.');
  }
  return provider === 'gemini'
    ? [`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}`, { 'x-goog-api-key': key }]
    : [`https://api.openai.com/v1/models/${encodeURIComponent(model)}`, { authorization: 'Bearer ' + key }];
}
