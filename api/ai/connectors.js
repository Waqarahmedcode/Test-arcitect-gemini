import { json, errorResponse, HttpError } from '../../lib/canva.js';
import { assertBrowserOrigin, assertProvider, input, catalog, vaultReady, status, saveCookie, clearCookie, load, assertModel, modelRequest } from '../../lib/ai-connectors.js';

export function GET(request) {
  return json({ ok:true, vaultReady:vaultReady(), catalog, providers:status(request), custom:{ enabled:false, reason:'A provider-specific adapter must be approved first.' } });
}
export async function POST(request) {
  try {
    assertBrowserOrigin(request);
    const body = await input(request, 8000);
    const provider = assertProvider(body.provider);
    if (body.action === 'save' || body.action === 'remove') {
      const cookie = body.action === 'save' ? saveCookie(request, provider, body) : clearCookie(provider);
      const res = json({ ok:true });
      res.headers.set('set-cookie',cookie);
      return res;
    }
    if (body.action === 'check') {
      const saved = load(request, provider);
      if (!saved) throw new HttpError(409,'key_not_saved','Save this provider before checking a model.');
      const model = assertModel(provider, body.purpose, saved[body.purpose]);
      const [url,headers] = modelRequest(provider,model,saved.key);
      let check;
      try { check = await fetch(url,{ headers, redirect:'error', signal:AbortSignal.timeout(8000) }); }
      catch { throw new HttpError(502,'provider_unreachable','Provider did not respond. No generation was requested.'); }
      if (!check.ok) throw new HttpError(409,'model_check_failed','The provider did not confirm access to this model. Check key, model and project.');
      return json({ ok:true, model, verified:'metadata-only', generated:false });
    }
    throw new HttpError(400,'invalid_action','Choose save, remove or check.');
  } catch(e) { return errorResponse(e); }
}
