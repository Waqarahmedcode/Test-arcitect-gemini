import test from 'node:test';
import assert from 'node:assert/strict';
import {neonConfig} from '@neondatabase/serverless';
import {settingsPost,settingsGet} from '../lib/ai-settings.js';
import {ownerSignedIn,resolveSaved} from '../lib/ai-owner-vault.js';
import {catalog} from '../lib/ai-connectors.js';
const site='https://signaldesk-git-signaldesk-creat-57e762-waqarahmedcodes-projects.vercel.app';
const request=(cookie='',origin=site,host=site)=>new Request(host+'/api/ai/image',{headers:{cookie,origin,'sec-fetch-site':'same-origin'}});
const pair=c=>c.split(';')[0];
const user='owner@example.test';
const key='invented-gemini-fixture';
test('owner vault masks keys, persists across browsers, and sign-out never removes credentials',async()=>{
 const env={SESSION_SECRET:'synthetic-test-only-credential-vault-key',SIGNALDESK_VAULT_DATABASE_URL:'postgresql://fixture:fixture@example.test/db',SIGNALDESK_VAULT_OWNER_EMAIL:user,SIGNALDESK_VAULT_AUTH_URL:'https://auth.example.test/test/auth'};
 const prior=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]]));Object.assign(process.env,env);
 const original=globalThis.fetch,originalDriver=neonConfig.fetchFunction,table=new Map();
 try{
  globalThis.fetch=async(url,opts)=>{
   assert.match(String(url),/^https:\/\/auth\.example\.test/);
   const body=JSON.parse(opts.body);
   assert.equal(body.email,user);
   return Response.json({user:{id:'owner-subject',email:user,emailVerified:body.otp==='123456'}});
  };
  neonConfig.fetchFunction=async(_url,opts)=>{
   const {query,params}=JSON.parse(opts.body);
   let vals=[];
   if (/SELECT provider,payload/.test(query))vals=[...table];
   else if (/SELECT payload/.test(query)){let p=table.get(params[0]);if(p)vals=[[p]];}
   else if (/INSERT INTO signaldesk_vault.credentials/.test(query))table.set(params[0],params[1]);
   else if (/DELETE FROM/.test(query))table.delete(params[0]);
   else throw Error('Unexpected query: '+query);
   const fields=query.includes('SELECT provider,payload')?['provider','payload']:query.includes('SELECT payload')?['payload']:[];
   return Response.json({command:fields.length?'SELECT':'UPDATE',fields:fields.map(name=>({name,dataTypeID:25})),rows:vals,rowCount:vals.length});
  };
  assert.equal((await settingsPost(request(),{action:'vaultVerify',email:'notowner@example.test',code:'123456'})).status,400);
  assert.equal((await settingsPost(request(),{action:'vaultVerify',email:user,code:'000000'})).status,401);
  const signin=()=>settingsPost(request(),{action:'vaultVerify',email:user,code:'123456'});
  const one=pair((await signin()).headers.get('set-cookie'));
  const two=pair((await signin()).headers.get('set-cookie'));
  assert.ok(ownerSignedIn(request(one)));
  assert.ok(!ownerSignedIn(request(one.replace(/.$/,'!'))));
  assert.ok(!ownerSignedIn(request(one,'https://wrong.example','https://wrong.example')));
  const selections={provider:'gemini',image:catalog.gemini.image[0].id,text:catalog.gemini.text[0].id};
  assert.equal((await settingsPost(request(one),{action:'save',key,...selections})).status,200);
  assert.ok(!table.get('gemini').includes(key));
  const metadata=await (await settingsGet(request(two))).text();
  assert.ok(!metadata.includes(key));
  assert.equal(JSON.parse(metadata).providers.gemini.saved,true);
  assert.equal((await resolveSaved(request(two),'gemini')).key,key);
  const logout=await settingsPost(request(one),{action:'vaultLogout'});
  assert.match(logout.headers.get('set-cookie'),/Max-Age=0/);
  assert.equal(await resolveSaved(request(),'gemini'),null);
  assert.equal((await resolveSaved(request(two),'gemini')).key,key);
  await settingsPost(request(two),{action:'remove',provider:'gemini'});
  assert.equal(await resolveSaved(request(two),'gemini'),null);
 }finally{
  globalThis.fetch=original;neonConfig.fetchFunction=originalDriver;
  for(const [k,v] of Object.entries(prior)){if(v===undefined)delete process.env[k];else process.env[k]=v;}
 }
});
