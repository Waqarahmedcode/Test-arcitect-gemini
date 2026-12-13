(() => {
  const endpoint='/api/ai/image';
  const api=async body=>{
    const r=await fetch(endpoint,body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),cache:'no-store'}:{cache:'no-store'});
    const out=await r.json();
    if(!r.ok||!out.ok) throw new Error(out.error?.message||'Connector unavailable');
    return out;
  };
  const portals={gemini:'https://aistudio.google.com/app/apikey',openai:'https://platform.openai.com/api-keys'};
  const titles={gemini:'Google Gemini',openai:'OpenAI'};
  const add=(parent,tag,txt)=>{const el=document.createElement(tag);if(txt)el.textContent=txt;parent.append(el);return el};
  async function mount(root) {
    if (!root) return;
    root.replaceChildren();
    const status=add(root,'p','Checking provider settings…');
    status.className='small';
    try {
      const result=await api();
      if(!root.isConnected)return;
      status.textContent=result.vaultReady?'Keys stay encrypted across updates on this same browser and private URL. They expire after up to 90 days; reopening these settings before expiry can extend that. Clearing browser data removes them. No keys in exports.':'Secure key storage is unavailable on this deployment. No keys can be saved.';
      for(const provider of Object.keys(titles)){
        const data=result.providers[provider];
        const panel=add(root,'fieldset');
        panel.style.cssText='min-width:0;margin:0 0 12px;padding:10px;border:1px solid var(--line);border-radius:10px';
        const legend=add(panel,'legend');const mark=add(legend,'span',provider==='gemini'?'✦':'◉');mark.setAttribute('aria-hidden','true');mark.style.cssText='margin-inline-end:8px;color:'+(provider==='gemini'?'#4263d0':'#087c65');legend.append(document.createTextNode(titles[provider]));
        if(data.renewalDue)await api({action:'renew',provider}).catch(()=>{});
        if(!root.isConnected)return;
        const link=add(panel,'a',provider==='gemini'?'Get a Gemini key in Google AI Studio ↗':'Get an OpenAI API key ↗');link.href=portals[provider];link.target='_blank';link.rel='noopener noreferrer';
        const info=add(panel,'p',data.saved?(!data.image||!data.text?'Key locked. Pick a currently supported model; no new key needed.':'Key locked on this browser. Access and billing are not verified.'):'No key saved.');
        info.className='small';info.setAttribute('aria-live','polite');
        const label=add(panel,'label','API key');label.className='field';
        const key=add(label,'input');key.type='password';key.autocomplete='off';key.spellcheck=false;key.maxLength=512;
        key.placeholder=data.saved?'Leave blank to keep the saved key':'Paste a provider API key';
        key.disabled=!result.vaultReady||data.saved;
        if(data.saved&&result.vaultReady){const replace=add(panel,'button','Replace key');replace.type='button';replace.onclick=()=>{key.disabled=false;key.placeholder='Paste a new key';key.focus();};}
        const sels={};
        for(const [purpose,labelText] of [['image','Images and mockups'],['text','Writing model']]){
          const l=add(panel,'label',labelText);l.className='field';
          const sel=sels[purpose]=add(l,'select');
          for(const m of result.catalog[provider][purpose]) {const o=add(sel,'option',m.label);o.value=m.id;}
          if(data[purpose])sel.value=data[purpose];
        }
        const row=add(panel,'div');row.className='row';row.style.flexWrap='wrap';
        const save=add(row,'button',data.saved?'Save settings':'Lock & save key');save.type='button';save.disabled=!result.vaultReady;
        const verify=add(row,'button','Check saved models');verify.type='button';verify.disabled=!data.saved||!data.image||!data.text;
        const remove=add(row,'button','Remove key');remove.type='button';remove.disabled=!data.saved;
        save.onclick=async()=>{
          save.disabled=true;
          try{await api({action:'save',provider,key:key.value,image:sels.image.value,text:sels.text.value});key.value='';await mount(root);}
          catch(e){info.textContent=e.message;save.disabled=false;}
        };
        verify.onclick=async()=>{
          if(sels.image.value!==data.image||sels.text.value!==data.text){info.textContent='Save the model choices before checking.';return;}
          verify.disabled=true; info.textContent='Checking model access only. No image will be generated.';
          try{
            const results=await Promise.allSettled(['image','text'].map(purpose=>api({action:'check',provider,purpose})));
            info.textContent=results.map((r,i)=>(i?'Text':'Image')+(r.status==='fulfilled'?': listed by provider.':': access not confirmed.')).join(' ')+' Generation and free limits not verified.';
          }finally{verify.disabled=false;}
        };
        remove.onclick=async()=>{
          if(!window.confirm('Remove this saved key from this browser?'))return;
          remove.disabled=true;
          try{await api({action:'remove',provider});await mount(root);}
          catch(e){info.textContent=e.message;remove.disabled=false;}
        };
      }
      const custom=add(root,'fieldset');custom.style.cssText='min-width:0;margin:0 0 12px;padding:10px;border:1px solid var(--line);border-radius:10px';
      add(custom,'legend','Custom Connector');
      const p=add(custom,'p','Setup draft only. No requests or secrets until an API or MCP service is supported.');p.className='small';
      const l=add(custom,'label','Provider name');l.className='field';const name=add(l,'input');name.maxLength=60;name.placeholder='For example, a visual design provider';
      const kindLabel=add(custom,'label','Connection type');kindLabel.className='field';const kind=add(kindLabel,'select');
      for(const v of ['API','MCP']){const o=add(kind,'option',v);o.value=v;}
      const msg=add(custom,'p');msg.setAttribute('aria-live','polite');msg.className='small';
      try{const draft=JSON.parse(localStorage.getItem('signaldesk.connectorDraft')||'{}');name.value=typeof draft.name==='string'?draft.name:'';kind.value=draft.kind==='MCP'?'MCP':'API';}catch{}
      const draftSave=add(custom,'button','Save setup draft');draftSave.type='button';
      draftSave.onclick=()=>{const n=name.value.trim();if(!n){msg.textContent='Enter a provider name.';return;}try{localStorage.setItem('signaldesk.connectorDraft',JSON.stringify({name:n,kind:kind.value}));msg.textContent='Draft saved on this browser. Not connected.';}catch{msg.textContent='Browser storage is unavailable. Draft not saved.';}};
      const n=add(root,'p','Image generation is optional and requires confirmation for each request. No automatic provider fallback. Canva uses separate account sign-in.');
      n.className='small';
    } catch {
      status.textContent='Creative API settings could not load. Local templates remain available.';
    }
  }
  window.SignalDeskAI={mount};
})();
