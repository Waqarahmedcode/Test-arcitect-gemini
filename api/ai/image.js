import { HttpError, errorResponse, json } from '../../lib/canva.js';
import { assertBrowserOrigin, assertProvider, assertModel, input, load } from '../../lib/ai-connectors.js';

import { settingsGet, settingsPost } from '../../lib/ai-settings.js';
export function GET(request) { return settingsGet(request); }
const topics={general:'general audience',it:'software and IT teams',engineering:'engineers',healthcare:'healthcare workers',students:'students',workplace:'workplace teams',gym:'gym and fitness'};
async function quoteIdeas(request,data){
  const provider=assertProvider(data.provider),saved=load(request,provider);
  if(!saved)throw new HttpError(503,'ai_not_configured','Save a provider key first.');
  if(data.confirmed!==true||data.model!==saved.text)throw new HttpError(409,'confirmation_required','Confirm one potentially billed writing request.');
  const model=assertModel(provider,'text',saved.text),topic=Object.hasOwn(topics,data.sector)?topics[data.sector]:topics.general;
  const mood=['calm','bold','warm'].includes(data.mood)?data.mood:'calm';
  const prompt='Write three distinct original English apparel or social design phrases, each between 3 and 9 words, tone '+mood+', audience '+topic+'. Do not imitate slogans, quote famous people, identify real individuals, or make medical or product claims. Return only JSON in this form: {"lines":["one","two","three"]}.';
  const signal=AbortSignal.timeout(25000);
  const res=provider==='openai'
    ? await fetch('https://api.openai.com/v1/responses',{method:'POST',redirect:'error',signal,headers:{authorization:'Bearer '+saved.key,'content-type':'application/json'},body:JSON.stringify({model,input:prompt,max_output_tokens:650,store:false})})
    : await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent',{method:'POST',redirect:'error',signal,headers:{'x-goog-api-key':saved.key,'content-type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:'application/json',maxOutputTokens:650}})});
  if(!res.ok)throw new HttpError(502,'ai_failed','Writing request did not succeed. Nothing was retried.');
  const body=await res.json().catch(()=>({}));
  const raw=provider==='openai'?(body.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join(''):(body.candidates?.[0]?.content?.parts||[]).filter(x=>!x.thought).map(x=>x.text||'').join('');
  let lines;try{lines=JSON.parse(raw).lines;}catch{}
  if(!Array.isArray(lines)||lines.length!==3||lines.some(x=>typeof x!=='string'||x.trim().length<5||x.length>95||/[<>\n\r]/.test(x))||new Set(lines.map(x=>x.trim().toLowerCase())).size!==3)throw new HttpError(502,'invalid_draft','Writing provider did not return three usable quotes.');
  return json({ok:true,provider,model,lines:lines.map(x=>x.trim())});
}
export async function POST(request) {
  try {
    assertBrowserOrigin(request);
    const data=await input(request, 20000);
    if(data.action==='quoteIdeas')return await quoteIdeas(request,data);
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
