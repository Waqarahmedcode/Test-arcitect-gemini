import test from 'node:test';
import assert from 'node:assert/strict';
import { saveCookie, load, status, catalog } from '../lib/ai-connectors.js';
import { settingsGet, settingsPost } from '../lib/ai-settings.js';
const site='https://preview.example';
const sample='fixture-only-gemini-key';
const image=catalog.gemini.image[0].id,text=catalog.gemini.text[0].id;
const req=(jar='',origin=site,host=site)=>new Request(host+'/api/ai/image',{headers:{cookie:jar,origin,'sec-fetch-site':'same-origin'}});
const pair=cookie=>cookie.split(';')[0];
const day=86400000;
test('normal revisions keep key and selected models; blank-key model change keeps lock',async()=>{
 const now=Date.now, prior=process.env.SESSION_SECRET, alt=process.env.AI_CONNECTOR_SESSION_SECRET;
 delete process.env.AI_CONNECTOR_SESSION_SECRET;
 process.env.SESSION_SECRET='only-a-fictional-test-secret-for-the-vault-0123456';
 try {
  const issued=saveCookie(req(),'gemini',{key:sample,image,text});
  assert.match(issued,/Secure; HttpOnly; SameSite=Strict; Max-Age=7776000/);
  assert.ok(!issued.includes(sample));
  const browser=req(pair(issued));
  assert.equal(status(browser).gemini.text,text);
  const afterDeploy=await import('../lib/ai-connectors.js?separate-build');
  assert.equal(afterDeploy.load(browser,'gemini').key,sample);
  const selected=catalog.gemini.text[1].id;
  const revised=saveCookie(browser,'gemini',{key:'',image,text:selected});
  assert.equal(load(req(pair(revised)),'gemini').key,sample);
  const out=await (await settingsGet(req(pair(revised)))).text();
  assert.ok(!out.includes(sample));assert.equal(JSON.parse(out).providers.gemini.text,selected);
  assert.equal(load(req(pair(revised),'https://other.example','https://other.example'),'gemini'),null);
  const rejected=await settingsPost(req(pair(revised),'https://other.example'),{action:'renew',provider:'gemini'});
  assert.equal(rejected.status,403);
  Date.now=()=>now()+61*day;
  assert.equal(status(req(pair(revised))).gemini.renewalDue,true);
  const renewal=await settingsPost(req(pair(revised)),{action:'renew',provider:'gemini'});
  const renewed=renewal.headers.get('set-cookie');assert.ok(renewed);
  Date.now=()=>now()+91*day;
  assert.equal(load(req(pair(revised)),'gemini'),null);
  assert.equal(load(req(pair(renewed)),'gemini').key,sample);
  const removed=await settingsPost(req(pair(renewed)),{action:'remove',provider:'gemini'});
  assert.match(removed.headers.get('set-cookie'),/Max-Age=0/);
 }finally{
  Date.now=now;
  for(const [name,value] of [['SESSION_SECRET',prior],['AI_CONNECTOR_SESSION_SECRET',alt]]){if(value===undefined)delete process.env[name];else process.env[name]=value;}
 }
});
