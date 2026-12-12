import { test, afterEach, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import * as ai from '../api/ai/image.js';
const host='https://app.example';
const realFetch=globalThis.fetch;
const dummy='sk-fictional-openai-test-key';
const other='AI-fake-google-key-not-real';
const open={provider:'openai',key:dummy,image:'gpt-image-1',text:'gpt-5-mini'};
const gem={provider:'gemini',key:other,image:'gemini-nano-banana-3',text:'gemini-4-hydrogen'};
beforeEach(()=>{process.env.AI_CONNECTOR_SESSION_SECRET='unit-test-key-not-a-real-server-secret';globalThis.fetch=()=>assert.fail('Unexpected network request')});
afterEach(()=>{delete process.env.AI_CONNECTOR_SESSION_SECRET;globalThis.fetch=realFetch});
function req(path,body,cookie='',origin=host,hostName=host){
  return new Request(hostName+path,{method:body?'POST':'GET',headers:{'content-type':'application/json',...(origin?{origin}:{}),...(cookie?{cookie}:{})},...(body?{body:JSON.stringify(body)}:{})});
}
const config='/api/ai/image';
const image='/api/ai/image';
async function save(provider,cookie=''){
  const res=await ai.POST(req(config,{action:'save',...provider},cookie));
  assert.equal(res.status,200);
  return res.headers.get('set-cookie');
}
test('saved keys are encrypted and metadata never includes a secret',async()=>{
  const c=await save(open);
  assert.match(c,/Secure; HttpOnly; SameSite=Strict/);
  assert.ok(!c.includes(dummy));
  assert.equal((await ai.GET(req(config,null,c.split(';')[0])).json()).providers.openai.saved,true);
  assert.equal((await ai.GET(req(config)).json()).providers.openai.saved,false);
  assert.ok(!(await ai.GET(req(config,null,c)).text()).includes(dummy));
  assert.equal((await ai.GET(req(config,null,c,host,'https://another.example')).json()).providers.openai.saved,false);
  const raw=c.split(';')[0];
  const eq=raw.indexOf('=')+1;
  const changed=raw.slice(0,eq)+(raw[eq]==='A'?'B':'A')+raw.slice(eq+1);
  assert.equal((await ai.GET(req(config,null,changed)).json()).providers.openai.saved,false);
});
test('changes reject foreign or absent origins, unsafe model IDs and unknown providers',async()=>{
  for(const origin of ['https://other.example',''])assert.equal((await ai.POST(req(config,{action:'save',...open},'',origin))).status,403);
  for(const x of [{...open,image:'https://other.example'},{...open,provider:'custom',url:'https://other.example'}]){
    assert.equal((await ai.POST(req(config,{action:'save',...x}))).status,400);
  }
  const gone=await ai.POST(req(config,{action:'remove',provider:'openai'}));
  assert.match(gone.headers.get('set-cookie'),/Max-Age=0/);
});
test('no encryption key means credentials cannot be saved',async()=>{
  const saved=process.env.SESSION_SECRET;delete process.env.SESSION_SECRET;delete process.env.AI_CONNECTOR_SESSION_SECRET;
  try{const r=await ai.POST(req(config,{action:'save',...open}));assert.equal(r.status,503);assert.equal(r.headers.get('set-cookie'),null);}
  finally{if(saved!==undefined)process.env.SESSION_SECRET=saved;}
});
test('an explicit model check fetches metadata from the chosen provider only',async()=>{
  const c=(await save(gem)).split(';')[0];
  globalThis.fetch=async(url,opt)=>{
    assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/gemini-nano-banana-3');assert.equal(opt.method,undefined);
    assert.equal(opt.headers['x-goog-api-key'],other);assert.equal(opt.redirect,'error');
    return new Response('{}');
  };
  const res=await ai.POST(req(config,{action:'check',provider:'gemini',purpose:'image'},c));
  assert.deepEqual(await res.json(),{ok:true,model:gem.image,verified:'metadata-only',generated:false});
});
test('explicit per-image confirmation selects a single provider with no fallback',async()=>{
  const c=[(await save(open)).split(';')[0],(await save(gem)).split(';')[0]].join('; ');
  const body={provider:'openai',model:open.image,prompt:'Fictional vintage mountain badge'};
  assert.equal((await ai.POST(req(image,body,c))).status,409);
  assert.equal((await ai.POST(req(image,{...body,confirmed:true}))).status,503);
  assert.equal((await ai.POST(req(image,{...body,confirmed:true,model:'different'},c))).status,409);
  let n=0;
  globalThis.fetch=async(url,opt)=>{
    n++;assert.equal(url,'https://api.openai.com/v1/images/generations');
    assert.equal(opt.headers.authorization,'Bearer '+dummy);
    assert.equal(JSON.parse(opt.body).n,1);
    return new Response(JSON.stringify({data:[{b64_json:'QUJD'}]}));
  };
  const hit=await ai.POST(req(image,{...body,confirmed:true},c));
  assert.equal((await hit.json()).image,'data:image/png;base64,QUJD');assert.equal(n,1);
  globalThis.fetch=async()=>{n++;return new Response(JSON.stringify({error:dummy}),{status:429});};
  const fail=await ai.POST(req(image,{...body,confirmed:true},c));
  assert.equal(fail.status,502);assert.ok(!(await fail.text()).includes(dummy));assert.equal(n,2);
});

test('the same preview host reopens a saved key over a later request without a provider call', async()=>{
  const c=(await save(gem)).split(';')[0];
  for(const suffix of ['?refresh=1','?build=next']){
    const r=await ai.GET(req(config+suffix,null,c));
    assert.equal((await r.json()).providers.gemini.saved,true);
  }
});

test('writing uses saved text model after one explicit confirmation and validates output',async()=>{
 const c=(await save(gem)).split(';')[0], data={action:'quoteIdeas',provider:'gemini',model:gem.text,sector:'gym',mood:'bold'};
 assert.equal((await ai.POST(req(config,data,c))).status,409);
 let sent=0;
 globalThis.fetch=async(url,opt)=>{
   sent++; assert.match(url,/gemini-4-hydrogen:generateContent$/); const body=JSON.parse(opt.body);
   assert.equal(body.generationConfig.responseMimeType,'application/json');
   assert.match(body.contents[0].parts[0].text,/gym and fitness/);
   return new Response(JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify({lines:['Show up for the set','Make every rep count','Train with steady focus']})}]}}]}));
 };
 const res=await ai.POST(req(config,{...data,confirmed:true},c));assert.equal(res.status,200);
 assert.equal((await res.json()).lines.length,3);assert.equal(sent,1);
 globalThis.fetch=async()=>new Response(JSON.stringify({candidates:[{content:{parts:[{text:'{"lines":["Repeat","Repeat","Repeat"]}'}]}}]}));
 assert.equal((await ai.POST(req(config,{...data,confirmed:true},c))).status,502);
});

test('social AI checks one text call, locks scope, rejects repetitive compositions and never returns HTML',async()=>{
 const c=(await save(gem)).split(';')[0], data={action:'socialIdeas',provider:'gemini',model:gem.text,platform:'Instagram',headline:'Fixture',notes:'editorial'};
 assert.equal((await ai.POST(req(config,data,c))).status,409);
 const layouts=['split-studio','stacked-cover','feature-tiles'], styles=['Editorial','Minimal','Bold'];
 const plans=layouts.map((layout,i)=>({layout,style:styles[i],surface:'flat',bg:'#ffffff',ink:'#121212',accent:'#ff5511',name:'Concept '+i,reason:'Test',html:'<script>alert(1)</script>'}));
 const payload=concepts=>new Response(JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify({concepts})}]}}]}));
 let calls=0;
 globalThis.fetch=async(url,opt)=>{
  calls++;assert.match(url,/gemini-4-hydrogen:generateContent$/);assert.match(JSON.parse(opt.body).contents[0].parts[0].text,/retain native editable text and shapes/);
  return payload(plans);
 };
 const res=await ai.POST(req(config,{...data,confirmed:true},c));assert.equal(res.status,200);
 const out=await res.json();assert.equal(out.concepts.length,3);assert.equal(calls,1);assert.ok(out.concepts.every(p=>!p.html));
 assert.equal((await ai.POST(req(config,{...data,confirmed:true,recent:[layouts[0]]},c))).status,502);
 globalThis.fetch=async()=>payload([plans[0],plans[0],plans[2]]);
 assert.equal((await ai.POST(req(config,{...data,confirmed:true},c))).status,502);
});

test('logo AI requires consent, keeps scope specific and returns unique vector instructions only',async()=>{
 const c=(await save(open)).split(';')[0], input={action:'logoIdeas',provider:'openai',model:open.text,brand:'Meridian',logoType:'wordmark'};
 assert.equal((await ai.POST(req(config,input,c))).status,409);
 const styles=['Minimal','Editorial','Bold'],forms=['open-corner','round-seal','top-notch'];
 let calls=0;
 globalThis.fetch=async (url,opt)=>{
  calls++;assert.equal(url,'https://api.openai.com/v1/responses');const b=JSON.parse(opt.body);assert.equal(b.model,open.text);
  assert.match(b.input,/wordmark/);
  const concepts=forms.map((form,i)=>({form,style:styles[i],name:'Form '+i,typography:'sans',ink:'#222222',accent:'#bb5522',svg:'<svg/>'}));
  return new Response(JSON.stringify({output:[{content:[{type:'output_text',text:JSON.stringify({concepts})}]}]}));
 };
 const res=await ai.POST(req(config,{...input,confirmed:true},c));assert.equal(res.status,200);assert.equal(calls,1);
 assert.ok((await res.json()).concepts.every(x=>!x.svg));
 assert.equal((await ai.POST(req(config,{...input,confirmed:true,recent:[forms[0]]},c))).status,502);
});

test('AI website directions are an opt-in text call, preserve fixed rules and return three different families',async()=>{
 const c=(await save(open)).split(';')[0],body={action:'websiteIdeas',provider:'openai',model:open.text,category:'portfolio',notes:'Use a restrained style'};
 assert.equal((await ai.POST(req(config,body,c))).status,409);
 const family=['split','editorial','catalog'], motif=['soft','square','cut'];
 let count=0;globalThis.fetch=async(url,opt)=>{
  count++;assert.equal(url,'https://api.openai.com/v1/responses');assert.match(JSON.parse(opt.body).input,/Keep existing branding, photos, prices, copy, and links/);
  const concepts=family.map((f,i)=>({family:f,motif:motif[i],style:'Editorial',name:'Direction '+i,reason:'Intent',html:'<script>x</script>'}));
  return new Response(JSON.stringify({output:[{content:[{type:'output_text',text:JSON.stringify({concepts})}]}]}));
 };
 const response=await ai.POST(req(config,{...body,confirmed:true},c));assert.equal(response.status,200);
 const out=await response.json();assert.equal(count,1);assert.equal(out.concepts.length,3);assert.ok(out.concepts.every(x=>!x.html));
});
