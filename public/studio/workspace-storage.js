'use strict';
/* Local-only workspace persistence. Keep the old localStorage key and backup schema. */
(function (w) {
  function create(key) {
    let dbPromise, lastStamp = 0;
    const dbName = key + '.durable';
    const store = 'workspace';
    const valid = x => x && Array.isArray(x.ideas) && Array.isArray(x.products);
    const stamp = x => Number.isSafeInteger(x?.__sdSavedAt) && x.__sdSavedAt > 0 ? x.__sdSavedAt : 0;
    function parse(str) {
      try {const x=JSON.parse(str);return valid(x)?x:null;} catch {return null;}
    }
    function open() {
      if (!dbPromise) {
        dbPromise = new Promise((resolve,reject) => {
          const req = w.indexedDB.open(dbName,1);
          let blocked=false;
          req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(store))req.result.createObjectStore(store);};
          req.onerror=()=>reject(req.error);
          req.onblocked=()=>{blocked=true;reject(new Error('Browser database upgrade is blocked'));};
          req.onsuccess=()=>{
            const db=req.result;
            if(blocked){db.close();return;}
            db.onversionchange=()=>{db.close();dbPromise=null;};
            resolve(db);
          };
        }).catch(err=>{dbPromise=null;throw err;});
      }
      return dbPromise;
    }
    async function readDurable() {
      const db=await open();
      return await new Promise((resolve,reject)=>{
        const t=db.transaction(store,'readonly'), req=t.objectStore(store).get('draft');
        t.onabort=()=>reject(t.error || req.error);
        req.onerror=()=>reject(req.error);
        req.onsuccess=()=>resolve(req.result);
      });
    }
    async function writeDurable(text, when) {
      const db=await open();
      return await new Promise((resolve,reject)=>{
        const t=db.transaction(store,'readwrite'), os=t.objectStore(store), req=os.get('draft');
        t.oncomplete=()=>resolve();
        t.onabort=()=>reject(t.error || req.error);
        req.onsuccess=()=>{if((req.result?.when || 0)<=when)os.put({text,when},'draft');};
      });
    }
    function readLocal() {try{return parse(w.localStorage.getItem(key));}catch{return null;}}
    async function latest() {
      const local=readLocal();
      let durable;
      try{durable=parse((await readDurable())?.text);}catch{}
      const useDurable=durable&&(!local||stamp(durable)>stamp(local));
      const data=useDurable?durable:local;
      lastStamp=Math.max(lastStamp,stamp(data));
      if(data)delete data.__sdSavedAt;
      return {data,mode:useDurable?'durable':'local'};
    }
    function classify(err) {return err?.name==='QuotaExceededError'||err?.name==='NS_ERROR_DOM_QUOTA_REACHED'||err?.code===22||err?.code===1014?'quota':'blocked';}
    function save(state,onStatus) {
      const when=lastStamp=Math.max(Date.now(),lastStamp+1);
      let text;
      try{text=JSON.stringify({...state,__sdSavedAt:when});}catch{onStatus('blocked');return false;}
      try{w.localStorage.setItem(key,text);onStatus('local');return true;}catch(err){
        const fallbackReason=classify(err);
        onStatus('pending');
        // Do not delete the existing local entry; it remains a last-known-good draft.
        writeDurable(text,when).then(()=>{if(when===lastStamp)onStatus('durable');},
          dbErr=>{if(when===lastStamp)onStatus(classify(dbErr)==='quota'||fallbackReason==='quota'?'quota':'blocked');});
        return false;
      }
    }
    return {latest,save};
  }
  const MAX_EDGE=1600;
  const MAX_DATA_URL=560000; // roughly 410 KiB decoded, excluding container overhead
  function readPhoto(blob,credit) {
    return new Promise((resolve,reject)=>{
      const url=w.URL.createObjectURL(blob), image=new w.Image();
      const clean=()=>w.URL.revokeObjectURL(url);
      image.onerror=()=>{clean();reject(new Error('This file is not a supported image'));};
      image.onload=()=>{
        try {
          if(!image.naturalWidth||!image.naturalHeight)throw new Error('This file has no visible image.');
          const canvas=w.document.createElement('canvas');
          let scale=Math.min(1,MAX_EDGE/Math.max(image.naturalWidth,image.naturalHeight));
          const opaque=blob.type==='image/jpeg';
          for(let step=0;step<9;step++,scale*=0.77){
            const iw=canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
            const ih=canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
            const ctx=canvas.getContext('2d');
            if(!ctx)throw new Error('Image preparation is unavailable in this browser.');
            ctx.drawImage(image,0,0,iw,ih);
            // Keep small PNGs and rasterized logos lossless where possible.
            if(step===0&&/^image\/(?:png|svg\+xml)$/.test(blob.type)){
              const png=canvas.toDataURL('image/png');
              if(png.length<=MAX_DATA_URL){resolve({src:png,iw,ih,credit});return;}
            }
            // WebP retains alpha. If unsupported, keep PNG for non-JPEG inputs.
            for(const quality of [.91,.80,.68]){
              const webp=canvas.toDataURL('image/webp',quality);
              const src=webp.startsWith('data:image/webp;')?webp:
                opaque?canvas.toDataURL('image/jpeg',quality):webp;
              if(/^data:image\/(?:png|webp|jpeg);base64,/.test(src)&&src.length<=MAX_DATA_URL){
                resolve({src,iw,ih,credit});return;
              }
              if(!webp.startsWith('data:image/webp;')&&!opaque) break;
            }
          }
          reject(new Error('This image is too large for the editor. Resize it before adding it.'));
        } catch(err){reject(err);} finally{clean();}
      };
      image.src=url;
    });
  }
  w.SignalDeskWorkspaceStorage={create,readPhoto};
})(globalThis);
