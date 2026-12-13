import {randomBytes,createHmac,timingSafeEqual,createCipheriv,createDecipheriv,hkdfSync} from 'node:crypto';
import {neon} from '@neondatabase/serverless';
import {HttpError,json} from './canva.js';
import {assertProvider,assertModel,load,status,clearCookie} from './ai-connectors.js';

const session='__Secure-sd_vault', age=60*60*24*7;
const durableId='signaldesk.owner-creative-vault.v1';
const previewHost='signaldesk-git-signaldesk-creat-57e762-waqarahmedcodes-projects.vercel.app';
const config=()=>({db:process.env.SIGNALDESK_VAULT_DATABASE_URL,auth:process.env.SIGNALDESK_VAULT_AUTH_URL,email:process.env.SIGNALDESK_VAULT_OWNER_EMAIL?.trim().toLowerCase(),secret:process.env.SIGNALDESK_VAULT_CRYPTO_SECRET||process.env.SESSION_SECRET});
export function cloudReady(req){const c=config();return new URL(req.url).hostname===previewHost&&!!(c.db&&c.auth&&c.email&&c.secret?.length>=32);}
const signed=(part,secret)=>createHmac('sha256',secret).update(durableId+'|session|'+part).digest('base64url');
const attrs=n=>'; Path=/api/ai; Secure; HttpOnly; SameSite=Strict; Max-Age='+n;
export function ownerSignedIn(req){
 if(!cloudReady(req))return false;
 const values=(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(session+'='));
 if(values.length!==1)return false;
 const [p,m,extra]=values[0].slice(session.length+1).split('.');
 if(!p||!m||extra||p.length>160||m.length!==43)return false;
 const expected=signed(p,config().secret);
 if(Buffer.byteLength(m)!==expected.length||!timingSafeEqual(Buffer.from(m),Buffer.from(expected)))return false;
 try{const v=JSON.parse(Buffer.from(p,'base64url').toString());return v.email===config().email&&Number.isSafeInteger(v.exp)&&v.exp>Date.now();}catch{return false;}
}
const db=()=>neon(config().db);
const cryptKey=()=>Buffer.from(hkdfSync('sha256',config().secret,'signaldesk owner vault credential encryption',durableId,32));
const aad=provider=>Buffer.from(durableId+'|'+config().email+'|'+assertProvider(provider));
function seal(provider,data){
 const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',cryptKey(),iv);c.setAAD(aad(provider));
 return Buffer.concat([iv,c.update(JSON.stringify(data)),c.final(),c.getAuthTag()]).toString('base64url');
}
function open(provider,value){
 try{
  const b=Buffer.from(value,'base64url');if(b.length<29||b.length>2200)throw Error();
  const d=createDecipheriv('aes-256-gcm',cryptKey(),b.subarray(0,12));d.setAAD(aad(provider));d.setAuthTag(b.subarray(-16));
  const v=JSON.parse(Buffer.concat([d.update(b.subarray(12,-16)),d.final()]).toString());
  if(!/^[A-Za-z0-9_.-]{12,512}$/.test(v.key)||typeof v.image!=='string'||typeof v.text!=='string')throw Error();
  return v;
 }catch{throw new HttpError(503,'vault_unavailable','Saved vault credential could not be read. Nothing was changed.');}
}
export async function resolveSaved(req,provider){
 if(!ownerSignedIn(req))return load(req,provider);
 const sql=db();const rows=await sql`SELECT payload FROM signaldesk_vault.credentials WHERE provider=${assertProvider(provider)}`;
 return rows.length?open(provider,rows[0].payload):null;
}
const maskChoice=(provider,purpose,v)=>{try{return assertModel(provider,purpose,v);}catch{return null;}};
export async function matchedStatus(req){
 const local=status(req); if(!ownerSignedIn(req))return local;
 const sql=db(),rows=await sql`SELECT provider,payload FROM signaldesk_vault.credentials`;
 return Object.fromEntries(Object.keys(local).map(provider=>{
  const row=rows.find(x=>x.provider===provider),v=row?open(provider,row.payload):null;
  return [provider,{saved:!!v,image:maskChoice(provider,'image',v?.image),text:maskChoice(provider,'text',v?.text),renewalDue:false,browserSaved:local[provider].saved}];
 }));
}
async function postIdentity(req,path,body){
 const origin=new URL(req.url).origin;
 const r=await fetch(config().auth.replace(/\/$/,'')+path,{method:'POST',headers:{'content-type':'application/json',origin},body:JSON.stringify(body),signal:AbortSignal.timeout(12000),redirect:'error'});
 return {ok:r.ok,data:await r.json().catch(()=>null)};
}
export async function cloudAction(req,body){
 if(!cloudReady(req))throw new HttpError(503,'vault_unavailable','Owner Vault is unavailable. Your browser settings are unchanged.');
 const c=config();
 if(body.action==='vaultLogout'){const r=json({ok:true});r.headers.append('set-cookie',session+'='+attrs(0));return r;}
 if(body.action==='vaultEmail'){
  if(String(body.email||'').trim().toLowerCase()!==c.email)throw new HttpError(403,'vault_owner','Use the approved owner email.');
  const sql=db(),guard=await sql`INSERT INTO signaldesk_vault.otp_limit(bucket) VALUES ('owner') ON CONFLICT(bucket) DO UPDATE SET last_sent=now() WHERE signaldesk_vault.otp_limit.last_sent < now()-interval '2 minutes' RETURNING bucket`;
  if(!guard.length)throw new HttpError(429,'vault_wait','Please wait two minutes before requesting another code.');
  const r=await postIdentity(req,'/email-otp/send-verification-otp',{email:c.email,type:'sign-in'});
  if(!r.ok)throw new HttpError(503,'otp_unavailable','The sign-in service did not accept this code request.');
  return json({ok:true,requested:true});
 }
 if(body.action==='vaultVerify'){
  if(String(body.email||'').trim().toLowerCase()!==c.email||!/^\d{6}$/.test(String(body.code||'')))throw new HttpError(400,'vault_code','Enter the six-digit code sent to the owner email.');
  const r=await postIdentity(req,'/sign-in/email-otp',{email:c.email,otp:String(body.code)});
  if(!r.ok||r.data?.user?.email?.toLowerCase()!==c.email||r.data?.user?.emailVerified!==true||!r.data?.user?.id)throw new HttpError(401,'vault_code','Could not verify the code. Check that it is the latest code.');
  const p=Buffer.from(JSON.stringify({email:c.email,exp:Date.now()+age*1000})).toString('base64url');
  const res=json({ok:true});res.headers.append('set-cookie',session+'='+p+'.'+signed(p,c.secret)+attrs(age));return res;
 }
 if(!ownerSignedIn(req))throw new HttpError(403,'vault_owner','Sign in to the Owner Vault first.');
 const provider=assertProvider(body.provider),sql=db();
 if(body.action==='remove'){
  await sql`DELETE FROM signaldesk_vault.credentials WHERE provider=${provider}`;
  const r=json({ok:true});r.headers.append('set-cookie',clearCookie(provider));return r;
 }
 if(body.action==='vaultMigrate'){
  const item=load(req,provider);if(!item)throw new HttpError(409,'no_local_key','No saved browser key to move.');
  const value=seal(provider,{key:item.key,image:item.image,text:item.text});
  const inserted=await sql`INSERT INTO signaldesk_vault.credentials(provider,payload) VALUES (${provider},${value}) ON CONFLICT DO NOTHING RETURNING provider`;
  if(!inserted.length)throw new HttpError(409,'vault_exists','The vault already has a key. Use Replace key or keep the existing one.');
  const r=json({ok:true});r.headers.append('set-cookie',clearCookie(provider));return r;
 }
 if(body.action==='save'){
  const candidate=typeof body.key==='string'?body.key.trim():'';
  const image=assertModel(provider,'image',body.image),text=assertModel(provider,'text',body.text);
  if(candidate){
   if(!/^[A-Za-z0-9_.-]{12,512}$/.test(candidate))throw new HttpError(400,'invalid_key','Enter a key without spaces.');
   const payload=seal(provider,{key:candidate,image,text});
   await sql`INSERT INTO signaldesk_vault.credentials(provider,payload) VALUES (${provider},${payload}) ON CONFLICT(provider) DO UPDATE SET payload=excluded.payload,updated_at=now()`;
  }else{
   const rows=await sql`SELECT payload FROM signaldesk_vault.credentials WHERE provider=${provider}`;
   if(!rows.length)throw new HttpError(400,'missing_key','Paste a key or move the saved browser key.');
   const old=rows[0].payload, payload=seal(provider,{key:open(provider,old).key,image,text});
   const changed=await sql`UPDATE signaldesk_vault.credentials SET payload=${payload},updated_at=now() WHERE provider=${provider} AND payload=${old} RETURNING provider`;
   if(!changed.length)throw new HttpError(409,'vault_conflict','The key changed in another browser. Reopen settings to try again.');
  }
  const r=json({ok:true});r.headers.append('set-cookie',clearCookie(provider));return r;
 }
 throw new HttpError(400,'invalid_action','Unknown Owner Vault action.');
}
