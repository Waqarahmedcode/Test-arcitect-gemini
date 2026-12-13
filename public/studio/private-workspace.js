(()=>{
'use strict';
const endpoint='/api/ai/image?workspace=1',mark='signaldesk.cloud-workspace-revision.v1',max=3_300_000;
async function request(copy=false,payload){
 const res=await fetch(endpoint+(copy?'&copy=1':''),{method:payload?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:payload?{'content-type':'application/json'}:undefined,body:payload});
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
   const body=JSON.stringify({expectedRevision:cloudRev,workspace:getLocal()});
   if(new Blob([body]).size>max)throw Error('This workspace is too large for cloud save. Export a workspace JSON backup or reduce the image sizes.');
   const j=await request(false,body);busy(false);keepRevision(j.revision);describe(j);say('Saved to your private cloud'+(j.updated?' · '+stamp(j.updated):'')+'. Your device copy is still here.');
  }catch(e){busy(false);say(e.message);if(e.http===409)save.disabled=true;}
 };
 restore.onclick=async()=>{
  if(working||!cloudRev)return;
  if(!window.confirm('Replace the workspace in this browser with the private cloud copy? Export Workspace JSON first if you need to keep this browser’s version.'))return;
  busy(true);say('Opening the private cloud copy…');const before=JSON.stringify(getLocal());
  try{
   const j=await request(true);
   if(!j.workspace||!j.revision)throw Error('No cloud copy is available.');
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
