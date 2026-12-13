import {createCipheriv,createDecipheriv,createHash,hkdfSync,randomBytes} from 'node:crypto';
import {neon} from '@neondatabase/serverless';
import {cloudReady,ownerSignedIn} from '../../lib/ai-owner-vault.js';
import {readBody} from '../../lib/request.js';

const LIMIT=3_300_000;
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store, private','x-content-type-options':'nosniff','vary':'Cookie'}});
const error=(status,message)=>json({ok:false,error:{message}},status);
const config=()=>({
 db:process.env.SIGNALDESK_VAULT_DATABASE_URL,
 owner:process.env.SIGNALDESK_VAULT_OWNER_EMAIL?.trim().toLowerCase(),
 secret:process.env.SIGNALDESK_VAULT_CRYPTO_SECRET||process.env.SESSION_SECRET
});
const ownerKey=(owner)=>createHash('sha256').update('signaldesk-workspace-v1|'+owner).digest('hex');
const cipherKey=(secret)=>Buffer.from(hkdfSync('sha256',secret,'Signal Desk workspace v1','private browser workspace backup',32));
function seal(data,identity,secret){
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',cipherKey(secret),iv);
 cipher.setAAD(Buffer.from(identity));
 return Buffer.concat([iv,cipher.update(data,'utf8'),cipher.final(),cipher.getAuthTag()]).toString('base64url');
}
function open(value,identity,secret){
 const bytes=Buffer.from(value,'base64url');
 if(bytes.length<29||bytes.length>LIMIT+28)throw Error('Invalid workspace');
 const cipher=createDecipheriv('aes-256-gcm',cipherKey(secret),bytes.subarray(0,12));
 cipher.setAAD(Buffer.from(identity));cipher.setAuthTag(bytes.subarray(-16));
 return JSON.parse(Buffer.concat([cipher.update(bytes.subarray(12,-16)),cipher.final()]).toString('utf8'));
}
const valid=data=>data?.version===3&&Array.isArray(data.ideas)&&Array.isArray(data.products)&&data.config&&typeof data.config==='object'&&!Array.isArray(data.config)&&data.products.every(p=>typeof p?.id==='string'&&Array.isArray(p.versions)&&typeof p.config?.category==='string');
const clean=data=>({version:3,ideas:data.ideas,products:data.products,config:data.config,assetPresets:Array.isArray(data.assetPresets)?data.assetPresets:[],settings:{workspace:String(data.settings?.workspace||'Creative workspace').slice(0,120)},selectedProduct:String(data.selectedProduct||'').slice(0,128),selectedIdea:String(data.selectedIdea||'').slice(0,128)});
const exists=async sql=>!!(await sql`SELECT to_regclass('signaldesk_vault.workspace_snapshot_v1') AS name`)[0]?.name;

export function makeWorkspaceApi(deps={ready:cloudReady,authorized:ownerSignedIn,config,connect:neon}){
 return async request=>{
  if(!['GET','POST'].includes(request.method))return error(405,'Method not allowed.');
  if(!deps.ready(request))return error(503,'Private cloud storage is unavailable on this Preview.');
  if(!deps.authorized(request))return error(401,'Sign in to Owner Vault to use the private workspace.');
  if(request.method==='POST'&&request.headers.get('origin')!==new URL(request.url).origin)return error(403,'Cross-site request blocked.');
  const c=deps.config(),sql=deps.connect(c.db),id=ownerKey(c.owner);
  try{
   if(request.method==='GET'){
    if(!await exists(sql))return json({ok:true,revision:0});
    const read=new URL(request.url).searchParams.get('copy')==='1';
    const rows=read?await sql`SELECT revision, changed_at, payload FROM signaldesk_vault.workspace_snapshot_v1 WHERE owner_id=${id}`:await sql`SELECT revision, changed_at FROM signaldesk_vault.workspace_snapshot_v1 WHERE owner_id=${id}`;
    const row=rows[0];if(!row)return json({ok:true,revision:0});
    return json({ok:true,revision:row.revision,updated:row.changed_at,...(read?{workspace:open(row.payload,id,c.secret)}:{})});
   }
   let body;
   try{body=JSON.parse((await readBody(request,LIMIT)).toString('utf8'));}catch(e){return e.status===413?error(413,'This workspace is too large for private cloud save. Export a JSON backup or reduce the images.'):error(400,'Could not read this workspace.');}
   if(!Number.isInteger(body.expectedRevision)||body.expectedRevision<0||!valid(body.workspace))return error(400,'Could not validate this workspace. Local changes were kept.');
   const serialized=JSON.stringify(clean(body.workspace));if(Buffer.byteLength(serialized)>LIMIT)return error(413,'This workspace is too large. Local changes were kept.');
   if(!await exists(sql)){
    if(body.expectedRevision!==0)return error(409,'The cloud copy changed. Check it before trying again.');
    await sql.transaction([
      sql`SELECT pg_advisory_xact_lock(140931218)`,
      sql`CREATE TABLE IF NOT EXISTS signaldesk_vault.workspace_snapshot_v1 (owner_id text PRIMARY KEY, revision integer NOT NULL CHECK (revision>0), payload text NOT NULL, changed_at timestamptz NOT NULL DEFAULT now())`
    ]);
   }
   const payload=seal(serialized,id,c.secret),rev=body.expectedRevision;
   const rows=rev===0
    ? await sql`INSERT INTO signaldesk_vault.workspace_snapshot_v1(owner_id,revision,payload) VALUES(${id},1,${payload}) ON CONFLICT(owner_id) DO NOTHING RETURNING revision, changed_at`
    : await sql`UPDATE signaldesk_vault.workspace_snapshot_v1 SET revision=revision+1,payload=${payload},changed_at=now() WHERE owner_id=${id} AND revision=${rev} RETURNING revision, changed_at`;
   if(!rows.length)return error(409,'A newer cloud copy exists. Nothing was overwritten.');
   return json({ok:true,revision:rows[0].revision,updated:rows[0].changed_at});
  }catch{return error(503,'The private workspace could not be reached. Local changes were kept.');}
 };
}
const handle=makeWorkspaceApi();
export const GET=handle;
export const POST=handle;
