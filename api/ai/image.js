import { HttpError, errorResponse, json } from '../../lib/canva.js';
import { assertBrowserOrigin, assertProvider, assertModel, input, load } from '../../lib/ai-connectors.js';

import { settingsGet, settingsPost } from '../../lib/ai-settings.js';
export function GET(request) { return settingsGet(request); }
export async function POST(request) {
  try {
    assertBrowserOrigin(request);
    const data=await input(request, 20000);
    if (Object.hasOwn(data,'action')) return await settingsPost(request,data);
    const provider=assertProvider(data.provider);
    const saved=load(request,provider);
    if (!saved) throw new HttpError(503,'ai_not_configured','Save a provider key in Settings → Creative APIs.');
    if (data.confirmed !== true || data.model !== saved.image) {
      throw new HttpError(409,'confirmation_required','Review this model and confirm one potentially billed image.');
    }
    const model=assertModel(provider,'image',saved.image);
    const prompt=typeof data.prompt==='string'?data.prompt.trim().slice(0,4000):'';
    if (prompt.length < 8) throw new HttpError(400,'missing_prompt','Describe the artwork you want.');
    const transparent=data.transparent!==false;
    const signal=AbortSignal.timeout(120000);
    let res;
    if (provider==='openai') {
      res=await fetch('https://api.openai.com/v1/images/generations',{
        method:'POST',headers:{authorization:'Bearer '+saved.key,'content-type':'application/json'},signal,redirect:'error',
        body:JSON.stringify({model,prompt,size:'1024x1024',quality:'medium',background:transparent?'transparent':'opaque',n:1}),
      });
    } else {
      res=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{
        method:'POST',headers:{'x-goog-api-key':saved.key,'content-type':'application/json'},signal,redirect:'error',
        body:JSON.stringify({contents:[{parts:[{text:prompt+(transparent?'\nIsolated artwork on a plain white background, no text.':'')}]}],
          generationConfig:{responseModalities:['IMAGE'],candidateCount:1}}),
      });
    }
    if (!res.ok) throw new HttpError(502,'ai_failed',`The provider rejected the image request (HTTP ${res.status}). Nothing was retried.`);
    const body=await res.json().catch(()=>({}));
    const part=body.candidates?.[0]?.content?.parts?.find(p=>p.inlineData?.data);
    const b64=provider==='openai'?body.data?.[0]?.b64_json:part?.inlineData?.data;
    const mime=provider==='openai'?'image/png':part?.inlineData?.mimeType;
    if (!b64 || typeof b64!=='string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64) || !['image/png','image/jpeg','image/webp'].includes(mime)) {
      throw new HttpError(502,'ai_failed','No supported image was returned. Nothing was retried.');
    }
    return json({ok:true,provider,model,image:`data:${mime};base64,${b64}`,needsCutout:provider==='gemini'&&transparent});
  } catch(err) {
    return errorResponse(err instanceof HttpError ? err : new HttpError(502,'ai_failed','Image request failed. Nothing was retried.'));
  }
}
