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
      if(result.cloudReady){
        const account=add(root,'fieldset');account.style.cssText='margin:0 0 12px;padding:10px;border:1px solid var(--line);border-radius:10px';
        add(account,'legend','Owner Vault · phone and desktop');const msg=add(account,'p',result.ownerSignedIn?'Signed in. Vault keys stay saved until removed or replaced.':'Browser mode is active. Sign in here to use the same saved keys from other browsers.');msg.className='small';msg.setAttribute('aria-live','polite');
        if(result.ownerSignedIn){const logout=add(account,'button','Sign out of Vault');logout.type='button';logout.onclick=async()=>{logout.disabled=true;try{await api({action:'vaultLogout'});await mount(root);}catch(e){msg.textContent=e.message;logout.disabled=false;}};}
        else{
          const l=add(account,'label','Owner email');l.className='field';const email=add(l,'input');email.type='email';email.autocomplete='email';
          const send=add(account,'button','Email me a code');send.type='button';
          const step=add(account,'div');step.hidden=true;const cl=add(step,'label','Sign-in code');cl.className='field';const code=add(cl,'input');code.inputMode='numeric';code.autocomplete='one-time-code';code.maxLength=6;
          const sign=add(step,'button','Sign in to Vault');sign.type='button';
          send.onclick=async()=>{if(!email.reportValidity()||!email.value.trim())return;send.disabled=true;try{await api({action:'vaultEmail',email:email.value});step.hidden=false;msg.textContent='Code requested. Check your email.';code.focus();}catch(e){msg.textContent=e.message;}finally{send.disabled=false;}};
          sign.onclick=async()=>{sign.disabled=true;try{await api({action:'vaultVerify',email:email.value,code:code.value.trim()});code.value='';await mount(root);}catch(e){msg.textContent=e.message;sign.disabled=false;}};
        }
      }
      for(const provider of Object.keys(titles)){
        const data=result.providers[provider];
        const panel=add(root,'fieldset');
        panel.style.cssText='min-width:0;margin:0 0 12px;padding:10px;border:1px solid var(--line);border-radius:10px';
        const legend=add(panel,'legend');const mark=add(legend,'span',provider==='gemini'?'✦':'◉');mark.setAttribute('aria-hidden','true');mark.style.cssText='margin-inline-end:8px;color:'+(provider==='gemini'?'#4263d0':'#087c65');legend.append(document.createTextNode(titles[provider]));
        if(data.renewalDue&&!result.ownerSignedIn)await api({action:'renew',provider}).catch(()=>{});
        if(!root.isConnected)return;
        const link=add(panel,'a',provider==='gemini'?'Get a Gemini key in Google AI Studio ↗':'Get an OpenAI API key ↗');link.href=portals[provider];link.target='_blank';link.rel='noopener noreferrer';
        const info=add(panel,'p',data.saved?(!data.image||!data.text?'Key locked. Pick a currently supported model; no new key needed.':result.ownerSignedIn?'Key locked in Owner Vault. Access and billing are not verified.':'Key locked on this browser. Access and billing are not verified.'):'No key saved.');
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
        if(result.ownerSignedIn&&data.browserSaved&&!data.saved){const migrate=add(row,'button','Move browser key to Vault');migrate.type='button';migrate.onclick=async()=>{migrate.disabled=true;try{await api({action:'vaultMigrate',provider});await mount(root);}catch(e){info.textContent=e.message;migrate.disabled=false;}};}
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
          if(!window.confirm(result.ownerSignedIn?'Remove this Vault key for all signed-in devices? It will not revoke the key at its provider.':'Remove this saved key from this browser?'))return;
          remove.disabled=true;
          try{await api({action:'remove',provider});await mount(root);}
          catch(e){info.textContent=e.message;remove.disabled=false;}
        };
      }
      const costs=add(root,'details');add(costs,'summary','API pricing and usage');
      const caps=add(costs,'p','A saved API key does not tell Signal Desk your remaining quota, credits, or whether projects are billed. Check the provider dashboard for actual usage. This calculator never calls the provider.');caps.className='small';
      const link=(title,href)=>{const note=add(costs,'p');const a=add(note,'a',title);a.href=href;a.target='_blank';a.rel='noopener noreferrer';};
      link('Gemini project rate limits','https://aistudio.google.com/rate-limit');link('Gemini published pricing','https://aistudio.google.com/docs/pricing');link('OpenAI account usage','https://platform.openai.com/usage');
      const qtyLabel=add(costs,'label','Paid units you expect to use');qtyLabel.className='field';const qty=add(qtyLabel,'input');qty.type='number';qty.min='0';qty.step='any';
      const m=add(costs,'label','Provider price per unit (USD)');m.className='field';const rate=add(m,'input');rate.type='number';rate.min='0';rate.step='any';
      const calc=add(costs,'p','Enter both numbers for an estimate.');calc.setAttribute('aria-live','polite');
      const update=()=>{const v=Number(qty.value)*Number(rate.value);calc.textContent=qty.value!==''&&rate.value!==''&&qty.validity.valid&&rate.validity.valid&&Number.isFinite(v)?'Estimated USD '+v.toFixed(v<1?4:2)+' before tax. Not a bill or free-tier check.':'Enter both numbers for an estimate.';};qty.oninput=rate.oninput=update;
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
