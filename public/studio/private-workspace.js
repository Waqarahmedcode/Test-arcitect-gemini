(()=>{
'use strict';
const endpoint='/api/ai/image?workspace=1',mark='signaldesk.cloud-workspace-revision.v1',max=3_300_000,chunkSize=1_800_000,maxWorkspace=32*1024*1024;
async function request(copy=false,payload,extra=''){
 const res=await fetch(endpoint+(copy?'&copy=1':'')+extra,{method:payload?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:payload?{'content-type':'application/json'}:undefined,body:payload});
 let j;try{j=await res.json();}catch{throw Error('Private cloud storage is not reachable. Local work has not changed.');}
 if(!res.ok||!j.ok){const e=Error(j.error?.message||'Private cloud request failed.');e.http=res.status;throw e;}
 return j;
}
const readRevision=()=>{try{return Number(localStorage.getItem(mark)||'0');}catch{return 0;}};
const keepRevision=n=>{try{localStorage.setItem(mark,String(n));}catch{}};
async function mount(root,getLocal,restoreLocal){
 let cloudRev=0,working=false;
 const note=root.querySelector('[data-cloud-status]'),save=root.querySelector('[data-cloud-save]'),restore=root.querySelector('[data-cloud-restore]'),check=root.querySelector('[data-cloud-status-check]');
 const say=text=>{if(root.isConnected)note.textContent=text;};
 const busy=on=>{working=on;for(const el of [save,restore,check])el.disabled=on;};
 const stamp=value=>{const date=new Date(value);return Number.isFinite(+date)?date.toLocaleString():'';};
 function describe(j){
  cloudRev=j.revision;
  if(!j.revision)say('No cloud copy yet. Save this browser’s workspace when you’re ready.');
  else say('Private cloud copy available'+(j.updated?' · '+stamp(j.updated):'')+'. Cloud saves are manual.');
  save.disabled=cloudRev>0&&readRevision()!==cloudRev;restore.disabled=!cloudRev;
  if(save.disabled&&cloudRev>0)say('A cloud copy exists. Open or restore it here before saving from this browser; your local copy is unchanged.');
 }
 async function status(){
  if(working)return;
  busy(true);say('Checking private storage…');
  try{const j=await request();busy(false);describe(j);}
  catch(e){busy(false);save.disabled=restore.disabled=true;say(e.message);}
 }
 check.onclick=status;
 save.onclick=async()=>{
  if(working)return;
  if(cloudRev>0&&readRevision()!==cloudRev){say('A newer cloud copy exists. Nothing was overwritten.');return;}
  if(!window.confirm('Save your projects, history and current draft to your private Signal Desk cloud workspace? API keys are not included.'))return;
  busy(true);say('Saving private cloud copy…');
  try{
   const workspace=getLocal(),body=JSON.stringify({expectedRevision:cloudRev,workspace});
   let j;
   if(new Blob([body]).size<=max)j=await request(false,body);
   else{
    const bytes=new TextEncoder().encode(JSON.stringify(workspace));
    if(bytes.length>maxWorkspace)throw Error('This workspace exceeds the 32 MiB cloud-copy limit. Your local work is unchanged. Export workspace JSON as a backup.');
    const upload=crypto.randomUUID(),parts=Math.ceil(bytes.length/chunkSize);
    for(let i=0;i<parts;i++){
      say('Saving private cloud copy · part '+(i+1)+' of '+parts);
      const sub=bytes.subarray(i*chunkSize,(i+1)*chunkSize);let binary='';
      for(let offset=0;offset<sub.length;offset+=16384)binary+=String.fromCharCode(...sub.subarray(offset,offset+16384));
      await request(false,JSON.stringify({action:'part',expectedRevision:cloudRev,upload,part:i,data:btoa(binary)}));
    }
    j=await request(false,JSON.stringify({action:'commit',expectedRevision:cloudRev,upload,parts,size:bytes.length}));
   }busy(false);keepRevision(j.revision);describe(j);say('Saved to your private cloud'+(j.updated?' · '+stamp(j.updated):'')+'. Your device copy is still here.');
  }catch(e){busy(false);say(e.message);if(e.http===409)save.disabled=true;}
 };
 restore.onclick=async()=>{
  if(working||!cloudRev)return;
  if(!window.confirm('Replace the workspace in this browser with the private cloud copy? Export Workspace JSON first if you need to keep this browser’s version.'))return;
  busy(true);say('Opening the private cloud copy…');const before=JSON.stringify(getLocal());
  try{
   const j=await request(true);
   if(!j.revision)throw Error('No cloud copy is available.');
   if(j.parts){
    if(!Number.isInteger(j.size)||j.size<1||j.size>maxWorkspace||j.parts!==Math.ceil(j.size/chunkSize))throw Error('Invalid cloud copy size.');
    const bytes=new Uint8Array(j.size);let offset=0;
    for(let i=0;i<j.parts;i++){
      say('Opening private cloud copy · part '+(i+1)+' of '+j.parts);
      const part=await request(false,undefined,'&part='+i+'&revision='+j.revision);
      if(part.part!==i||part.revision!==j.revision||typeof part.data!=='string')throw Error('The cloud copy changed. Local work was kept.');
      const bin=atob(part.data);if(bin.length!==Math.min(chunkSize,bytes.length-offset))throw Error('The cloud copy is incomplete. Local work was kept.');
      for(let k=0;k<bin.length;k++)bytes[offset++]=bin.charCodeAt(k);
    }
    if(offset!==bytes.length)throw Error('The cloud copy is incomplete. Local work was kept.');
    j.workspace=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
   }
   if(!j.workspace)throw Error('No cloud copy is available.');
   if(before!==JSON.stringify(getLocal()))throw Error('This browser changed while the cloud copy was loading. Nothing was replaced.');
   if(!restoreLocal(j.workspace))throw Error('The cloud copy did not match this app’s workspace format. Local work was kept.');
   keepRevision(j.revision);busy(false);describe(j);say('Cloud copy opened in this browser.');
  }catch(e){busy(false);say(e.message);}
 };
 root.querySelector('[data-copy-chrome]').onclick=async()=>{
  const url=location.origin+'/?workspace=cloud';
  try{await navigator.clipboard.writeText(url);say('Private workspace link copied. Paste it into Chrome.');}
  catch{const field=root.querySelector('[data-chrome-address]');field.hidden=false;field.value=url;field.select();say('Copy this link and paste it into Chrome.');}
 };
 await status();
}
window.SignalDeskWorkspaceCloud={mount};
})();
