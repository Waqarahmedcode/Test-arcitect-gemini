import {createCipheriv,createDecipheriv,createHash,hkdfSync,randomBytes} from 'node:crypto';
import {neon} from '@neondatabase/serverless';
import {cloudReady,ownerSignedIn} from './ai-owner-vault.js';
import {readBody} from './request.js';

const LIMIT=3_300_000, CHUNK=1_800_000, MAX=32*1024*1024, MAX_PARTS=Math.ceil(MAX/CHUNK);
const uploadOk=x=>typeof x==='string'&&/^[a-f0-9-]{36}$/.test(x);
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
function openText(value,identity,secret){
 const bytes=Buffer.from(value,'base64url');
 if(bytes.length<29||bytes.length>LIMIT+28)throw Error('Invalid workspace');
 const cipher=createDecipheriv('aes-256-gcm',cipherKey(secret),bytes.subarray(0,12));
 cipher.setAAD(Buffer.from(identity));cipher.setAuthTag(bytes.subarray(-16));
 return Buffer.concat([cipher.update(bytes.subarray(12,-16)),cipher.final()]).toString('utf8');
}
const valid=data=>data?.version===3&&Array.isArray(data.ideas)&&Array.isArray(data.products)&&data.config&&typeof data.config==='object'&&!Array.isArray(data.config)&&data.products.every(p=>typeof p?.id==='string'&&Array.isArray(p.versions)&&typeof p.config?.category==='string');
const clean=data=>({version:3,ideas:data.ideas,products:data.products,config:data.config,assetPresets:Array.isArray(data.assetPresets)?data.assetPresets:[],settings:{workspace:String(data.settings?.workspace||'Creative workspace').slice(0,120)},selectedProduct:String(data.selectedProduct||'').slice(0,128),selectedIdea:String(data.selectedIdea||'').slice(0,128)});
const exists=async sql=>!!(await sql`SELECT to_regclass('signaldesk_vault.workspace_snapshot_v1') AS name`)[0]?.name;

const decodeManifest=value=>{
 if(typeof value!=='string'||!value.startsWith('chunks:'))return null;
 const [,upload,num,bytes]=value.split(':');const parts=Number(num),size=Number(bytes);
 if(!uploadOk(upload)||!Number.isInteger(parts)||parts<1||parts>MAX_PARTS||!Number.isInteger(size)||size<1||size>MAX||Math.ceil(size/CHUNK)!==parts)throw Error('Invalid cloud manifest');
 return {upload,parts,size};
};
const cloudChunkExists=async sql=>!!(await sql`SELECT to_regclass('signaldesk_vault.workspace_chunks_v1') AS name`)[0]?.name;
async function prepare(sql,chunk=false){
 if(await exists(sql)&&(!chunk||await cloudChunkExists(sql)))return;
 const qs=[sql`SELECT pg_advisory_xact_lock(140931218)`,sql`CREATE TABLE IF NOT EXISTS signaldesk_vault.workspace_snapshot_v1 (owner_id text PRIMARY KEY, revision integer NOT NULL CHECK (revision>0), payload text NOT NULL, changed_at timestamptz NOT NULL DEFAULT now())`];
 if(chunk)qs.push(sql`CREATE TABLE IF NOT EXISTS signaldesk_vault.workspace_chunks_v1(owner_id text NOT NULL, upload_id uuid NOT NULL, part smallint NOT NULL, bytes integer NOT NULL CHECK(bytes>0 AND bytes<=1800000), payload text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(owner_id,upload_id,part))`);
 await sql.transaction(qs);
}
async function commit(sql,id,rev,payload){
 return rev===0
  ?await sql`INSERT INTO signaldesk_vault.workspace_snapshot_v1(owner_id,revision,payload) VALUES(${id},1,${payload}) ON CONFLICT(owner_id) DO NOTHING RETURNING revision, changed_at`
  :await sql`UPDATE signaldesk_vault.workspace_snapshot_v1 SET revision=revision+1,payload=${payload},changed_at=now() WHERE owner_id=${id} AND revision=${rev} RETURNING revision, changed_at`;
}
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
    const q=new URL(request.url).searchParams,part=q.get('part'),read=q.get('copy')==='1'||part!==null;
    const rows=read?await sql`SELECT revision, changed_at, payload FROM signaldesk_vault.workspace_snapshot_v1 WHERE owner_id=${id}`:await sql`SELECT revision, changed_at FROM signaldesk_vault.workspace_snapshot_v1 WHERE owner_id=${id}`;
    const row=rows[0];if(!row)return json({ok:true,revision:0});
    if(!read)return json({ok:true,revision:row.revision,updated:row.changed_at});
    const manifest=decodeManifest(row.payload);
    if(part!==null){
     const i=Number(part);
     if(!manifest||q.get('revision')!==String(row.revision)||!Number.isInteger(i)||i<0||i>=manifest.parts)return error(409,'The cloud copy changed while it was downloading. Try opening it again.');
     const found=await sql`SELECT payload FROM signaldesk_vault.workspace_chunks_v1 WHERE owner_id=${id} AND upload_id=${manifest.upload} AND part=${i}`;
     if(!found.length)return error(503,'A part of this cloud copy is unavailable. Local work was kept.');
     return json({ok:true,part:i,revision:row.revision,data:openText(found[0].payload,id+'|'+manifest.upload+'|'+i,c.secret)});
    }
    return json({ok:true,revision:row.revision,updated:row.changed_at,...(manifest?{parts:manifest.parts,size:manifest.size}:{workspace:JSON.parse(openText(row.payload,id,c.secret))})});
   }
   let body;
   try{body=JSON.parse((await readBody(request,LIMIT)).toString('utf8'));}catch(e){return e.status===413?error(413,'This workspace is too large for private cloud save. Export a JSON backup or reduce the images.'):error(400,'Could not read this workspace.');}
   if(!Number.isInteger(body.expectedRevision)||body.expectedRevision<0)return error(400,'Could not validate your save version.');
   if(body.action==='part'){
    const {upload,part,data}=body;
    if(!uploadOk(upload)||!Number.isInteger(part)||part<0||part>=MAX_PARTS||typeof data!=='string'||data.length>Math.ceil(CHUNK/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(data)||data.length%4!==0)return error(400,'Invalid upload part.');
    const bytes=Buffer.byteLength(data,'base64');if(bytes<1||bytes>CHUNK)return error(400,'Invalid upload part size.');
    await prepare(sql,true);
    if(part===0){
     const cur=await sql`SELECT revision FROM signaldesk_vault.workspace_snapshot_v1 WHERE owner_id=${id}`;
     if((cur[0]?.revision||0)!==body.expectedRevision)return error(409,'A newer cloud copy exists. Nothing was overwritten.');
     await sql`DELETE FROM signaldesk_vault.workspace_chunks_v1 AS old WHERE old.owner_id=${id} AND old.created_at<now()-interval '1 day' AND NOT EXISTS (SELECT 1 FROM signaldesk_vault.workspace_snapshot_v1 AS w WHERE w.owner_id=old.owner_id AND w.payload LIKE 'chunks:'||old.upload_id::text||':%')`;
    }
    const encrypted=seal(data,id+'|'+upload+'|'+part,c.secret);
    await sql`INSERT INTO signaldesk_vault.workspace_chunks_v1(owner_id,upload_id,part,bytes,payload) VALUES(${id},${upload},${part},${bytes},${encrypted}) ON CONFLICT(owner_id,upload_id,part) DO NOTHING`;
    return json({ok:true,part});
   }
   if(body.action==='commit'){
    const {upload,parts,size,expectedRevision}=body;
    if(!uploadOk(upload)||!Number.isInteger(size)||size<1||size>MAX||!Number.isInteger(parts)||Math.ceil(size/CHUNK)!==parts)return error(400,'Invalid workspace size.');
    if(!await exists(sql)||!await cloudChunkExists(sql))return error(409,'No complete upload was found. Local work was kept.');
    const list=await sql`SELECT part,bytes FROM signaldesk_vault.workspace_chunks_v1 WHERE owner_id=${id} AND upload_id=${upload} ORDER BY part`;
    if(list.length!==parts||list.some((r,i)=>r.part!==i||r.bytes!==(i===parts-1?size-CHUNK*i:CHUNK)))return error(409,'Some upload parts are missing. Nothing was overwritten.');
    const rows=await commit(sql,id,expectedRevision,'chunks:'+upload+':'+parts+':'+size);
    if(!rows.length)return error(409,'A newer cloud copy exists. Nothing was overwritten.');
    return json({ok:true,revision:rows[0].revision,updated:rows[0].changed_at});
   }
   if(!valid(body.workspace))return error(400,'Could not validate this workspace. Local changes were kept.');
   const serialized=JSON.stringify(clean(body.workspace));if(Buffer.byteLength(serialized)>LIMIT)return error(413,'This workspace is too large. Local changes were kept.');
   if(!await exists(sql)&&body.expectedRevision!==0)return error(409,'The cloud copy changed. Check it before trying again.');
   await prepare(sql);
   const payload=seal(serialized,id,c.secret),rows=await commit(sql,id,body.expectedRevision,payload);
   if(!rows.length)return error(409,'A newer cloud copy exists. Nothing was overwritten.');
   return json({ok:true,revision:rows[0].revision,updated:rows[0].changed_at});
  }catch{return error(503,'The private workspace could not be reached. Local changes were kept.');}
 };
}
const handle=makeWorkspaceApi();
export const GET=handle;
export const POST=handle;
