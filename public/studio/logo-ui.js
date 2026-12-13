/* Signaldesk — Logo Studio view (3 steps: Enter name → Choose design → Edit & export).
 * Uses the app's globals: state, save, render, toast, download, zip, uid, date, snapshot, esc, slug, go.
 */
(function (root) {
  'use strict';
  const S = root.Studio, Lg = () => S.logo;
  let editing = false, undo = [], mocks = {}, batchRun = null;
  const DARK = '#141518';

  // ---------- state ----------
  function ls() {
    if (!state.logo) state.logo = { input: { name: 'TERRAFOLD', letters: 'TF', industry: 'Interior Design', keywords: 'folded paper, warm, architectural', type: 'lettermark' }, concepts: [], history: [], shown: [], selected: 0, batch: [] };
    return state.logo;
  }
  const sel = () => ls().concepts[ls().selected];
  const setSel = (spec, pushUndo = true, restore=null) => { if (pushUndo && sel()) { undo.push({spec:JSON.stringify(sel()),restore}); if (undo.length > 50) undo.shift(); } ls().concepts[ls().selected] = spec; mocks = {}; save(); };
  const docOf = (spec) => Lg().build(spec);

  // ---------- previews ----------
  const svgImg = (doc, cls = '', style = '') => Studio.svg(doc).replace('<svg ', `<svg class="${cls}" style="${style}" role="img" aria-label="${esc(doc.name || 'Logo')}" `);
  function recolor(doc, fn) { return { ...doc, layers: doc.layers.map((l) => ({ ...l, fill: l.fill && typeof l.fill === 'string' ? fn(l.fill) : l.fill && l.fill.stops ? fn(l.fill.stops[0][1]) : l.fill, stroke: l.stroke ? fn(l.stroke) : l.stroke, color: l.color ? fn(l.color) : l.color })) }; }
  function previews(spec, doc) {
    const pal = Lg().palette(spec);
    const dark = recolor(doc, (c) => (S.contrast(c, DARK) < 2.2 ? (S.luminance(c) < 0.5 ? '#ffffff' : c) : c));
    const frame = doc.layers.find((l) => l.key === 'frame' && !l.hidden && S.isHex(l.fill)), ref = frame && S.luminance(frame.fill);
    // single ink: everything in one ink; details lighter than a filled frame are knocked out to paper
    const ink = recolor(doc, (c) => (frame && S.isHex(c) && S.luminance(c) > ref + 0.2 ? '#ffffff' : '#111111'));
    return [['Light', { ...doc, bg: pal.background }], ['Dark', { ...dark, bg: DARK }], ['Single ink', { ...ink, bg: '#ffffff' }]];
  }
  const checkRow = (c) => `<li class="lg-check ${c.status}"><span aria-hidden="true">${c.status === 'pass' ? '✓' : c.status === 'warn' ? '!' : '✕'}</span> ${esc(c.label)} <small>${esc(c.value)}</small></li>`;
  const checkSummary = (cs) => { const f = cs.filter((c) => c.status !== 'pass').length; return f ? pill(`${f} check${f > 1 ? 's' : ''} to review`, 'warn') : pill('All checks pass', 'good'); };

  // ---------- view ----------
  const options=(selected,list)=>list.map(([value,label])=>'<option value="'+esc(value)+'"'+(String(value)===String(selected??'')?' selected':'')+'>'+esc(label)+'</option>').join('');
  const typeOptions=(inp)=>options(inp.type,Object.entries(Lg().TYPES).map(([k,v])=>[k,v])).replace(
    /<option value="monogram"/,Lg().typesFor(inp).includes('monogram')?'<option value="monogram"':'<option disabled value="monogram"');
  const constructionOptions=(inp)=>options(inp.construction,[['','Automatic'],...Lg().constructionsFor(inp).map(c=>[c,Lg().CONSTRUCTIONS[c]])]);
  const lettersUsed=(inp)=>'Initials: '+esc(Lg().deriveLetters(inp.name,inp.letters))+(Lg().typesFor(inp).includes('monogram')?'':' · Enter two or three initials to use interlocking monograms.');
  const paletteSwatches=(p)=>['background','ink','accent'].map(k=>'<i style="background:'+p[k]+'"></i>').join('');
  const paletteName=(spec)=>Lg().palette(spec).name;
  const currentPaletteText=()=>sel()?'Concept '+(ls().selected+1)+' · '+esc(paletteName(sel())):'Choose a palette for the next three concepts.';
  const paletteButtons=(inp)=>Lg().PALETTES.map((p,i)=>`<button type="button" class="lg-palette-choice" data-lg="choosePreset" data-value="${i}" aria-pressed="${String(inp.palette)===String(i)&&!inp.customPalette}"><span class="lg-palette-bars" aria-hidden="true">${paletteSwatches(p)}</span><span>${esc(p.name)}</span></button>`).join('');
  const customDefaults=()=>{const p=sel()?Lg().palette(sel()):Lg().palette(ls().input);return {ink:p.ink,accent:p.accent,background:p.background};};
  const rerenderFocus=(selector,options={})=>{
    const x=window.scrollX,y=window.scrollY,r=$('.lg-palette-picker'),scroll=r?.scrollLeft||0;
    const opened=$('#lgCustomPalette')?.open;
    render();
    if(opened&&$('#lgCustomPalette'))$('#lgCustomPalette').open=true;
    if($('.lg-palette-picker'))$('.lg-palette-picker').scrollLeft=scroll;
    window.scrollTo({left:x,top:y,behavior:'instant'});
    if(selector)$(selector)?.focus({preventScroll:true});
    if(options.message)toast(options.message);
  };
  function applyStartingPalette(value,custom,focus){
    const inp=ls().input, restore={palette:inp.palette,customPalette:inp.customPalette?{...inp.customPalette}:undefined};
    if(custom&&!Lg().validCustomPalette(custom))return false;
    if(value===''){
      inp.palette='';delete inp.customPalette;save();rerenderFocus(focus);return true;
    }
    const prior=sel(), choice=custom?Number.isInteger(+prior?.palette)&&Lg().PALETTES[+prior.palette]?+prior.palette:0:+value;
    if(!Lg().PALETTES[choice])return false;
    inp.palette=custom?'custom':String(choice);
    if(custom)inp.customPalette={...custom};else delete inp.customPalette;
    if(prior)setSel(Lg().change(prior,{palette:choice,colors:{},customPalette:custom?{...custom}:undefined}),true,restore);
    else save();
    rerenderFocus(focus,{message:prior?'Palette applied to concept '+(ls().selected+1)+'. Undo is available.':null});
    return true;
  }
  function paletteSetup(inp){
    const custom=inp.customPalette||customDefaults(), names={ink:'Ink',accent:'Accent',background:'Background'};
    return `<div class="lg-palette-area"><div class="row between"><label class="field"><span>Palette preset</span><select data-lg-input="palette">${options(inp.palette,[['','Automatic'],...Lg().PALETTES.map((p,i)=>[i,p.name]),...(inp.customPalette?[['custom','Custom palette']]:[])])}</select></label><p class="small" id="lgPaletteApplied" aria-live="polite">${currentPaletteText()}</p></div>
    <div class="lg-palette-picker" role="group" aria-label="Palette samples">${paletteButtons(inp)}</div>
    <p class="small lg-palette-help">Swipe for more presets. A choice recolors the selected concept now and sets the palette for your next set. Other concepts are unchanged.</p>
    <details id="lgCustomPalette"><summary>Custom palette</summary><div class="lg-custom-colors">${Object.keys(names).map(k=>`<label class="field"><span>${names[k]} hex</span><input type="text" data-lg-custom="${k}" maxlength="7" autocomplete="off" spellcheck="false" value="${esc(custom[k])}"></label>`).join('')}</div><div class="row"><span id="lgCustomPreview" aria-hidden="true" class="lg-palette-bars">${paletteSwatches(custom)}</span><button type="button" data-lg="applyCustomPalette">Apply custom palette</button></div><p class="small" id="lgCustomMsg" role="status">Use three six-digit hex colors, e.g. #173b34. Ink and background must have 4.5:1 contrast.</p></details>
    </div>`;
  }

  function refreshStart(inp,changed) {
    const t=$('[data-lg-input="type"]'),c=$('[data-lg-input="construction"]');
    if(!t||!c)return;
    if(['name','letters','type'].includes(changed)){
      if(!Lg().typesFor(inp).includes(inp.type))inp.type='lettermark';
      if(!Lg().constructionsFor(inp).includes(inp.construction))inp.construction='';
      t.innerHTML=typeOptions(inp);
      c.innerHTML=constructionOptions(inp);c.disabled=!Lg().constructionsFor(inp).length;
      $('#lgLettersUsed').innerHTML=lettersUsed(inp);
      $('[data-lg-input="letters"]').placeholder=Lg().deriveLetters(inp.name);
    }
  }
  function view() {
    const L0 = ls(), inp = L0.input;
    const s = sel(), d = s && docOf(s);
    const step = (n, t, on) => `<span class="lg-step ${on ? 'on' : ''}"><b>${n}</b> ${t}</span>`;
    let html = head('Logo Studio', 'Set a direction, compare three editable vector concepts, then refine or export your logo.') +
      `<div class="lg-steps" aria-label="Progress">${step(1, 'Enter name', true)}${step(2, 'Choose design', L0.concepts.length)}${step(3, 'Edit & export', !!s)}</div>
      <section class="card stack" aria-labelledby="lg1"><h2 id="lg1">1 · Enter name</h2>
        <div class="grid two"><label class="field"><span>Business name (kept exactly as typed)</span><input data-lg-input="name" value="${esc(inp.name)}" autocomplete="organization"></label>
        <label class="field"><span>Initials (optional)</span><input data-lg-input="letters" value="${esc(inp.letters || '')}" maxlength="3" placeholder="${esc(Lg().deriveLetters(inp.name))}" aria-describedby="lgLettersUsed"></label>
        <label class="field"><span>Industry (optional)</span><input data-lg-input="industry" value="${esc(inp.industry || '')}" placeholder="e.g. Interior Design"></label>
        <label class="field"><span>Keywords (optional)</span><input data-lg-input="keywords" value="${esc(inp.keywords || '')}" placeholder="e.g. folded paper, warm"></label>
        </div>
        <fieldset class="lg-start-settings"><legend>Design direction</legend><div class="grid two">
        <label class="field"><span>Logo type</span><select data-lg-input="type">${typeOptions(inp)}</select></label>
        <label class="field"><span>Construction</span><select data-lg-input="construction" aria-describedby="lgLettersUsed" ${Lg().constructionsFor(inp).length?'':'disabled'}>${constructionOptions(inp)}</select></label>
        <label class="field"><span>Style</span><select data-lg-input="style">${options(inp.style,[['','Automatic'],...Lg().STYLE_NAMES.map(n=>[n,n==='Vintage'?'Vintage / Retro':n])])}</select></label>
        <label class="field"><span>Typography</span><select data-lg-input="typography">${options(inp.typography,[['','Automatic'],['serif','Serif'],['sans','Sans-serif'],['mono','Monospace']])}</select></label>
        <label class="field"><span>Shape edges</span><select data-lg-input="edges">${options(inp.edges||'original',[['original','Original'],['rounded','Rounded'],['sharp','Sharp'],['beveled','Beveled']])}</select></label>
        </div><p class="small" id="lgLettersUsed">${lettersUsed(inp)}</p>${paletteSetup(inp)}</fieldset>
        <div class="row"><button class="primary" data-lg="generate">✦ Generate 3 concepts</button><button type="button" data-lg="customAI">AI: New logo directions</button><button type="button" data-lg="newBrief">New logo brief</button>${L0.concepts.length ? `<button data-lg="more">↻ New concepts (keeps these)</button>` : ''}</div></section>`;
    html += '<details class="card"><summary>Logo design references and print guidance</summary><p class="small">Reference only. A wordmark uses the full name; a lettermark uses initials. Test one-colour and small sizes before selling.</p><p><a href="https://www.canva.com/logos/logo-inspiration/" target="_blank" rel="noopener noreferrer">Canva wordmark and lettermark examples ↗</a></p><p class="small">Download the editable RGB vector master and a transparent preview. CMYK print conversion and proofing are separate.</p></details>';
    if (L0.concepts.length) html += step2(L0);
    if (s) html += step3(s, d);
    return html;
  }

  function controls(s) {
    const cons = Lg().constructionsFor(s);
    const chip = (attr, val, cur, label) => `<button type="button" class="lg-chip" data-lg-set="${attr}" data-value="${esc(val)}" aria-pressed="${String(val) === String(cur)}">${esc(label)}</button>`;
    const frames = s.construction ? Lg().framesFor(s.construction) : s.type === 'emblem' ? ['circle', 'shield', 'ring'] : [];
    return `<div class="lg-controls">
      ${cons.length ? `<div class="field"><span>Construction <small>(only options that fit “${esc(Lg().deriveLetters(s.name, s.letters))}”)</small></span><div class="row">${cons.map((c) => chip('construction', c, s.construction, Lg().CONSTRUCTIONS[c])).join('')}</div></div>` : ''}
      ${s.type === 'wordmark' ? `<div class="field"><span>Wordmark treatment</span><div class="row">${Object.entries(Lg().WORDMARK).map(([k, v]) => chip('treatment', k, s.treatment || 'clean', v)).join('')}</div></div>` : ''}
      ${s.type === 'symbol' || s.type === 'combination' || s.type === 'emblem' ? `<div class="field"><span>Symbol</span><div class="row">${s.type !== 'symbol' ? chip('symbol', '', s.symbol || '', 'Letters') : ''}${Object.entries(Lg().SYMBOLS).map(([k, v]) => chip('symbol', k, s.symbol || '', v)).join('')}</div></div>` : ''}
      ${frames.length ? `<label class="field"><span>Frame / base shape</span><select data-lg-select="frame">${frames.map((f) => `<option value="${f}" ${f === s.frame ? 'selected' : ''}>${esc(Lg().INTEGRATED[f] || Lg().FRAMES[f]?.name || 'No frame')}</option>`).join('')}</select></label>` : ''}
      <div class="field"><span>Style</span><div class="row">${Lg().STYLE_NAMES.map((n) => chip('style', n, s.style, n)).join('')}</div></div>
      <div class="field"><span>Typography</span><div class="row">${[['serif', 'Serif'], ['sans', 'Sans-serif'], ['mono', 'Monospace']].map(([k, v]) => chip('typography', k, s.typography || 'sans', v)).join('')}</div></div>
      <div class="field"><span>Palette (one click recolours everything)</span><div class="row">${Lg().PALETTES.map((p, i) => `<button type="button" class="lg-swatch" data-lg-set="palette" data-value="${i}" aria-pressed="${!s.customPalette&&+s.palette===i}" title="${esc(p.name)}" aria-label="Palette ${esc(p.name)}"><i style="background:${p.symbol}"></i><i style="background:${p.accent}"></i><i style="background:${p.background}"></i></button>`).join('')}</div></div>
      <div class="field"><span>Shape edges</span><div class="row">${[['original', 'Original'], ['rounded', 'Rounded'], ['sharp', 'Sharp'], ['beveled', 'Beveled']].map(([k, v]) => chip('edges', k, s.edges || 'original', v)).join('')}</div></div>
    </div>`;
  }

  function step2(L0) {
    return `<section class="card stack" aria-labelledby="lg2"><div class="row between"><h2 id="lg2">2 · Choose design</h2><span class="small">Compare editable constructions, silhouettes and typefaces from the same input.</span></div>
      <div class="lg-concepts">${L0.concepts.map((c, i) => { const d = docOf(c), cs = Lg().checks(c, d);
        return `<article class="lg-concept ${i === L0.selected ? 'on' : ''}"><button type="button" class="lg-pick" data-lg="select" data-index="${i}" aria-pressed="${i === L0.selected}" aria-label="Select concept ${i + 1}" title="${i===L0.selected?'Current concept':'Select this concept'}"><div class="lg-canvas" style="background:${Lg().palette(c).background};aspect-ratio:${d.w}/${d.h}">${svgImg({...d,bg:Lg().palette(c).background})}</div></button>
        <p class="small"><b>Concept ${i + 1}</b>${i===L0.selected?' · Selected':''} — ${esc(c.directionName||Lg().describe(c))}</p>${checkSummary(cs)}<div class="row"><button data-lg="select" data-index="${i}">Select</button><button class="primary" data-lg="edit" data-index="${i}">✎ Open in editor</button></div></article>`; }).join('')}</div>
      ${sel() ? controls(sel()) : ''}
      ${L0.history.length ? `<details><summary>Earlier concepts (${L0.history.length} set${L0.history.length > 1 ? 's' : ''}, edits kept)</summary><div class="lg-history">${L0.history.map((set, hi) => `<div class="row">${set.map((c, ci) => `<button class="lg-mini" data-lg="restore" data-h="${hi}" data-c="${ci}" title="${esc(Lg().describe(c))}">${svgImg(docOf(c))}</button>`).join('')}</div>`).join('')}</div></details>` : ''}
      <details class="lg-adv"><summary>Advanced: batch run &amp; all 15 constructions</summary>
        <div class="row" style="margin-top:10px"><label class="field" style="max-width:180px"><span>Batch size</span><select id="lgBatchN">${[20, 30, 40, 50].map((n) => `<option>${n}</option>`).join('')}</select></label><button data-lg="batch" class="primary">Run batch</button><button data-lg="cancel" ${batchRun ? '' : 'disabled'}>Cancel</button><span class="small" id="lgBatchStatus">${L0.batch.length ? `${L0.batch.length} distinct candidates (near-duplicates removed)` : ''}</span></div>
        <progress id="lgProgress" max="100" value="0" style="width:100%;${batchRun ? '' : 'display:none'}"></progress>
        <div class="lg-grid" id="lgBatch">${L0.batch.map((c, i) => batchTile(c, i)).join('')}</div>
        <h3>All 15 supplied constructions</h3><div class="lg-grid">${Lg().REFERENCE_FRAMES.map((f) => refTile(f)).join('')}</div>
      </details></section>`;
  }
  const batchTile = (c, i) => `<div class="lg-tile">${svgImg(docOf(c))}<small>${esc(Lg().describe(c))}</small><div class="row"><button data-lg="useBatch" data-index="${i}">Use</button><button data-lg="retry" data-index="${i}" title="Regenerate this item">↻</button></div></div>`;
  function refSpec(f) {
    const s = sel() || { ...ls().input, style: 'Bold', typography: 'sans', palette: 0 }, map = { 'folded-ribbon': ['integrated', 'folded'], 'interwoven-initials': ['integrated', 'interwoven'], 'modular-blocks': ['modular', 'modular-blocks'], compass: ['letter-icon', 'compass'], 'negative-space': ['negative', 'negative-space'] };
    const [construction, frame] = map[f] || ['enclosed', f];
    return { ...ls().input, type: 'lettermark', construction, frame, style: s.style || 'Bold', typography: s.typography || 'sans', palette: s.palette || 0, edges: 'original', overrides: {}, extras: [] };
  }
  const refTile = (f) => `<div class="lg-tile">${svgImg(docOf(refSpec(f)))}<small>${esc(Lg().FRAMES[f].name)}</small><button data-lg="useRef" data-frame="${f}">Use</button></div>`;

  function step3(s, d) {
    const pal = Lg().palette(s), cs = Lg().checks(s, d), v = Lg().variants(s, d), tf = Lg().STYLES[s.style] || Lg().STYLES.Editorial;
    const lettersLayer = d.layers.find((l) => l.key === 'letters') || d.layers.find((l) => l.key === 'name');
    const fonts = [...new Set([...S.FONT_FAMILIES, 'Space Mono'])];
    return `<section class="card stack" aria-labelledby="lg3"><div class="row between"><h2 id="lg3">3 · Edit &amp; export</h2><div class="row"><button data-lg="undo" ${undo.length ? '' : 'disabled'}>↶ Undo</button><button data-lg="reset">Reset edits</button><button class="primary" data-lg="save">💾 Save revision</button><button type="button" data-lg="creativeArt">Optional image layer</button></div></div>
      <p class="small">${esc(Lg().describe(s))}${state.selectedProduct && current()?.config?.logoStudio ? ` · saved as product “${esc(current().config.brand)}” (${current().versions.length} revisions)` : ''}</p>
      <div class="lg-edit">
        <div>${editing ? '<div id="lgEditor"></div>' : `<div class="lg-stage">${svgImg(d)}</div><div class="row"><button class="primary" data-lg="edit" data-index="${ls().selected}">✎ Edit layers in the native editor</button></div>`}</div>
        <div class="stack lg-quick">
          <label class="field"><span>Letters / initials</span><input data-lg-letters value="${esc(Lg().deriveLetters(s.name, s.letters))}" maxlength="3" aria-describedby="lgLettersHelp"><small id="lgLettersHelp" class="small">Integrated and cut-out geometry is recomputed from the new letters.</small></label>
          <label class="field"><span>Font</span><select data-lg-select="font"><option value="">Style default (${esc((tf[s.typography || 'sans'] || tf.sans)[0])})</option>${fonts.map((f) => `<option ${f === s.font ? 'selected' : ''}>${esc(f)}</option>`).join('')}</select></label>
          <label class="field"><span>Letter spacing</span><input type="range" min="-0.05" max="0.3" step="0.01" data-lg-range="ls" value="${s.ls ?? tf.ls}"></label>
          <div class="field"><span>Colours (override)</span><div class="row">${[['letter', 'Text', lettersLayer && (lettersLayer.cutOnly ? pal.ink : lettersLayer.color || lettersLayer.stroke || pal.ink)], ['symbol', 'Symbol', pal.symbol], ['accent', 'Accent', pal.accent], ['background', 'Background', pal.background]].map(([k, label, val]) => `<label class="lg-color">${label}<input type="color" data-lg-color="${k}" value="${S.isHex(val) ? val : '#000000'}"></label>`).join('')}</div></div>
          <ul class="lg-checks" aria-label="Quality checks">${cs.map(checkRow).join('')}<li class="lg-check" id="lgPixelCheck">Measuring pixel balance…</li></ul>
        </div>
      </div>
      <h3>Previews</h3><div class="lg-previews">${previews(s, d).map(([n, pd]) => `<figure><div class="lg-pv" style="background:${pd.bg}">${svgImg({ ...pd })}</div><figcaption>${n}</figcaption></figure>`).join('')}
        <figure><div class="lg-sizes"><span>${svgImg(v.icon, '', 'width:16px;height:16px')}<small>16 px</small></span><span>${svgImg(v.icon, '', 'width:32px;height:32px')}<small>32 px</small></span><span class="lg-card">${svgImg(v.horizontal, '', 'width:96px;height:auto')}<small>Business card (3.5 × 2 in)</small></span></div><figcaption>Small sizes</figcaption></figure></div>
      <h3>Layouts</h3><div class="lg-variants">${['horizontal', 'stacked', 'icon'].map((k) => `<figure><div class="lg-canvas">${svgImg(v[k])}</div><figcaption>${{ horizontal: 'Horizontal', stacked: 'Stacked', icon: 'Compact icon' }[k]} <button data-lg="dlVariant" data-k="${k}">↓ SVG</button></figcaption></figure>`).join('')}</div>
      <details class="lg-adv" ${Object.keys(mocks).length ? 'open' : ''}><summary>Stationery mockups (optional) — business card, letterhead, envelope</summary>
        <div class="row" style="margin-top:10px"><button data-lg="mockups" class="primary">Render with this revision</button></div><div class="lg-mocks" id="lgMocks"></div></details>
      <div class="row"><button type="button" class="primary" data-lg="liveMockups">Live product mockups</button></div>
      <h3>Export</h3><div class="row"><label class="field" style="max-width:220px"><span>Background</span><select id="lgBg"><option value="transparent">Transparent</option><option value="white">White</option><option value="dark">Dark</option><option value="custom">Custom…</option></select></label><input type="color" id="lgBgCustom" value="${pal.background}" aria-label="Custom background colour"></div>
      <div class="row"><button data-lg="exportSvg">Editable SVG master</button><button data-lg="exportPng">Web transparent PNG</button><button data-lg="exportJpg">Light-background JPEG</button><button data-lg="exportBgPng">PNG with chosen background</button><button class="primary" data-lg="kit">⬇ Export Logo Kit (ZIP)</button></div>
      <p class="small">The kit holds the editable SVG master, transparent and background PNGs, a solid JPEG, palette.json, all three layouts, the Canva PPTX and any stationery mockups you rendered — all from this exact revision.</p></section>`;
  }

  // ---------- after render: editor, pixel check, mock canvases ----------
  async function mounted() {
    const s = sel(); if (!s) return;
    if (editing && $('#lgEditor')) {
      S.Editor.mount($('#lgEditor'), docOf(s), {
        palette: undefined,
        onChange: (d) => { const before = sel(), next = Lg().absorb(before, d); setSel(next); if (next.letters !== before.letters || next.name !== before.name) { render(); } },
        onDone: () => { editing = false; save(); render(); },
        onReset: () => { setSel({ ...sel(), overrides: {}, extras: [], layerOrder: [] }); render(); },
        onPhotoRequest: (cb) => photoDialog(cb),
      });
    }
    pixelCheck(s);
    if (Object.keys(mocks).length) drawMocks();
  }
  async function pixelCheck(s) {
    const el = $('#lgPixelCheck'); if (!el) return;
    try {
      const d = docOf(s), c = await S.toCanvas({ ...d, bg: null }, 120 / Math.max(d.w, d.h)), x = c.getContext('2d'), px = x.getImageData(0, 0, c.width, c.height).data;
      let sx = 0, sy = 0, n = 0;
      for (let y = 0; y < c.height; y++) for (let i = 0; i < c.width; i++) { const a = px[(y * c.width + i) * 4 + 3]; if (a > 20) { sx += i * a; sy += y * a; n += a; } }
      const off = n ? Math.hypot(sx / n / c.width - 0.5, sy / n / c.height - 0.5) : 0;
      el.className = 'lg-check ' + (off <= 0.05 ? 'pass' : 'warn');
      el.innerHTML = `<span aria-hidden="true">${off <= 0.05 ? '✓' : '!'}</span> Optical balance (ink centroid) <small>${(off * 100).toFixed(1)}% off centre</small>`;
    } catch { el.textContent = ''; }
  }
  const INFO = (s) => ({ person: 'Jordan Avery', role: 'Founder & Principal', email: `hello@${slug(s.name || 'studio').replace(/-/g, '')}.com`, phone: '+1 (555) 010-2030', web: `www.${slug(s.name || 'studio').replace(/-/g, '')}.com`, address: '24 Foundry Lane, Springfield' });
  async function renderMocks() {
    const s = sel(), d = docOf(s), v = Lg().variants(s, d), pal = Lg().palette(s);
    const o = { logo: v.horizontal, icon: v.icon, pal, name: s.name, info: INFO(s) };
    mocks = { 'business-card': await S.stationery.businessCard(o), letterhead: await S.stationery.letterhead(o), envelope: await S.stationery.envelope(o), revision: Lg().sig(s) + JSON.stringify(s.overrides || {}) };
    drawMocks();
  }
  function drawMocks() {
    const host = $('#lgMocks'); if (!host) return;
    host.replaceChildren();
    for (const k of ['business-card', 'letterhead', 'envelope']) {
      if (!mocks[k]) continue;
      const fig = document.createElement('figure'), img = document.createElement('img');
      img.src = mocks[k].toDataURL('image/png'); img.alt = `${k.replace('-', ' ')} mockup`; img.style.width = '100%'; img.style.borderRadius = '12px';
      const cap = document.createElement('figcaption'); cap.innerHTML = `${k.replace('-', ' ')} <button data-lg="dlMock" data-k="${k}">↓ PNG</button>`;
      fig.append(img, cap); host.append(fig);
    }
  }

  // ---------- exports ----------
  const bgChoice = () => { const v = $('#lgBg')?.value || 'transparent'; return v === 'white' ? '#ffffff' : v === 'dark' ? DARK : v === 'custom' ? $('#lgBgCustom').value : null; };
  const masterSvg = (s, d, bg = null) => Studio.svg({ ...d, bg }, { embedFonts: true, metadata: JSON.stringify({ generator: 'Signaldesk Logo Studio', spec: { ...s } }) });
  async function pngBytes(d, bg, size = 960, type = 'image/png') {
    const c = await S.toCanvas({ ...d, bg }, size / Math.max(d.w, d.h));
    return new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, type, 0.94))).arrayBuffer());
  }
  function brandSystem(s, doc, background) {
    const swatches = new Map(), typography = new Map();
    const add = (value, role) => {
      if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) return;
      const hex = value.toUpperCase();
      if (!swatches.has(hex)) swatches.set(hex, new Set());
      swatches.get(hex).add(role);
    };
    for (const [role, hex] of Object.entries(Lg().paletteJson(s, doc))) add(hex, role);
    add(background, 'export background');
    for (const layer of doc.layers) {
      if (layer.hidden || layer.cutOnly) continue;
      const role = layer.role || layer.name || layer.type;
      for (const key of ['fill','stroke','color']) {
        const paint = layer[key];
        add(paint, role);
        if (Array.isArray(paint?.stops)) for (const stop of paint.stops) add(stop[1], role);
      }
      if (layer.type === 'text' && layer.font) {
        const weight = layer.weight || 400;
        typography.set(layer.font + ':' + weight, { family: layer.font, weight });
      }
    }
    return { brand: s.name, concept: Lg().describe(s), colors: Array.from(swatches, ([hex, roles]) => ({ hex, roles: [...roles] })), typography: [...typography.values()], masterSize: { width: doc.w, height: doc.h }, layouts: ['horizontal','stacked','icon'] };
  }
  function brandGuide(system, variants) {
    const colors = system.colors.map(({hex,roles}) => '<li><span style="background:'+hex+'"></span><b>'+hex+'</b><small>'+esc(roles.join(', '))+'</small></li>').join('');
    const fonts = system.typography.map(({family,weight}) => esc(family)+' · '+esc(String(weight))).join('<br>') || 'The master mark uses vector shapes.';
    const layouts = system.layouts.map(key => '<figure>'+S.svg(variants[key],{embedFonts:true})+'<figcaption>'+({horizontal:'Horizontal',stacked:'Stacked',icon:'Compact icon'})[key]+'</figcaption></figure>').join('');
    return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(system.brand)+' brand guide</title><style>*{box-sizing:border-box}body{margin:auto;padding:clamp(18px,5vw,58px);max-width:1100px;font:16px/1.5 system-ui;color:#192722;background:#f5f5ee}h1{font-size:clamp(2rem,7vw,4rem);margin:.3em 0}h2{margin-top:1.5em}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;padding:0;list-style:none}li,figure{margin:0;border:1px solid #d7ded4;border-radius:12px;background:white;padding:12px}li span{display:block;height:70px;border:1px solid #d7ded4;border-radius:7px;margin-bottom:8px}li small{display:block}figure svg{display:block;width:100%;height:140px}figcaption{text-align:center;margin-top:10px}</style><body><h1>'+esc(system.brand)+'</h1><p>'+esc(system.concept)+'</p><h2>Color palette</h2><ul class="grid">'+colors+'</ul><h2>Typography</h2><p>'+fonts+'</p><h2>Logo layouts</h2><div class="grid">'+layouts+'</div><p>Use the editable SVG master or the matching SVG layout for scaled artwork. Live lettering may require the fonts listed above.</p></body></html>';
  }
  async function kit(b) {
    const s = sel(), d = docOf(s), name = slug(s.name || 'logo'), bg = bgChoice() || '#ffffff', v = Lg().variants(s, d), files = [];
    const system = brandSystem(s, d, bg);
    files.push({ name: 'brand-guide.html', content: brandGuide(system, v) }, { name: 'brand-system.json', content: JSON.stringify(system, null, 2) });
    files.push({ name: 'logo-transparent.svg', content: masterSvg(s, d) }, { name: 'logo-transparent.png', content: await pngBytes(d, null) },
      { name: 'logo-with-background.svg', content: masterSvg(s, d, bg) }, { name: 'logo-with-background.png', content: await pngBytes(d, bg) },
      { name: 'logo-with-background.jpg', content: await pngBytes(d, bg, 960, 'image/jpeg') },
      { name: 'palette.json', content: JSON.stringify(Lg().paletteJson(s, d), null, 2) });
    for (const k of ['horizontal', 'stacked', 'icon']) files.push({ name: `layouts/${name}-${k}.svg`, content: Studio.svg(v[k], { embedFonts: true }) }, { name: `layouts/${name}-${k}.png`, content: await pngBytes(v[k], null, 1200) });
    files.push({ name: `canva/${name}-logo.pptx`, content: Studio.pptx(d) });
    if (mocks.revision === Lg().sig(s) + JSON.stringify(s.overrides || {})) for (const k of ['business-card', 'letterhead', 'envelope']) if (mocks[k]) files.push({ name: `mockups/${name}-${k}.png`, content: new Uint8Array(await (await new Promise((ok) => mocks[k].toBlob(ok, 'image/png'))).arrayBuffer()) });
    files.push({ name: 'README.txt', content: `${s.name} — logo kit (${Lg().describe(s)})\n\nlogo-transparent.svg  editable RGB vector master (live text + vector paths)\nPrint: ask your printer for colour profile and PDF requirements; this kit does not convert to CMYK\nlogo-transparent.png  960 px, real transparency (cut-outs stay transparent)\nlogo-with-background.*  same geometry on ${bg}\npalette.json  exact HEX values of this revision\nbrand-guide.html  visual palette, typography and layouts\nbrand-system.json  machine-readable palette and typography\nlayouts/  horizontal, stacked and compact icon\ncanva/  PPTX for Canva → Import (cut-out letters shown in the background colour there)\nmockups/  stationery renders of this revision (if rendered)\n\nFonts are free Google Fonts.` });
    files.push({name:'BUYER-GUIDE.html',content:SDBuyerGuide.html({brand:s.name,category:'logo',files:files.map(f=>f.name)})});
    const guidePDF=await SDBuyerGuide.pdf('design').catch(()=>null);if(guidePDF)files.push({name:'BUYER-GUIDE.pdf',content:guidePDF});
    download(`${name}-logo-kit.zip`, zip(files));
  }

  // ---------- actions ----------
  const CONCEPT_COUNT = 3;
  let lastLogoForms=[],logoBriefRound=0,activeLogoBrief=null;
  const EDITORIAL_DIRECTIONS={
    mark:[
      ['Shared counter','Interlock letters around one deliberate negative-space opening; no enclosing border.'],
      ['Lead and inset','Give the first initial more height and tuck the second into its open side; preserve clear letter order.'],
      ['Stacked signature','Offset the initials vertically on one common axis. Test the pair as a compact icon at 32px.'],
      ['Heritage seal','Use a single restrained frame around compact initials; keep a visible margin between letter and frame.'],
    ],
    wordmark:[
      ['Quiet signature','Use one uninterrupted line of lettering with optical spacing. No emblem or ornamental stroke.'],
      ['Editorial masthead','Center the wordmark and give it one short rule above and a small closing rule below.'],
      ['Flush-left column','Align the name at the left edge, with a thin vertical margin rule and open space on the right.'],
      ['Contrast in weight','Keep the exact name on one baseline and use different weights to separate its natural word groups.'],
    ],
  };
  function logoDirectionBrief(inp,active,index){
    const p=Lg().palette(inp.palette==null||inp.palette===''?active||inp:inp),style=inp.style||active?.style||'Automatic',construction=inp.construction||active?.construction||'Automatic',type=inp.type;
    const pool=type==='wordmark'?EDITORIAL_DIRECTIONS.wordmark:EDITORIAL_DIRECTIONS.mark;
    const [title,structure]=pool[index%pool.length];
    return ('Brand: '+inp.name+'\nLogo type: '+(Lg().TYPES[type]||type)+' · Initials: '+Lg().deriveLetters(inp.name,inp.letters)+'\nStyle: '+style+' · Construction: '+(Lg().CONSTRUCTIONS[construction]||construction)+'\nPalette: '+p.name+' (ink '+p.ink+', accent '+p.accent+', background '+p.background+').\nDirection — '+title+': '+structure+'\nKeep the lettering editable and readable at small sizes.').slice(0,550);
  }
  function newLogoBrief(){
    const inp=ls().input,selected=sel(),brief=logoDirectionBrief(inp,selected?.type===inp.type?selected:null,logoBriefRound++);
    dialog('Logo design brief',`<div class="stack"><p class="small">Original local directions. Nothing is sent to a provider.</p><textarea rows="7" id="customLogoBrief" aria-label="Logo design brief">${esc(brief)}</textarea><div class="row"><button type="button" data-lg="newBrief">Refresh direction</button><button type="button" data-lg="copyBrief">Copy</button></div></div>`);
  }
  async function customLogo(){
    const L0=ls(),inp=structuredClone(L0.input),type=inp.type,selected=sel();
    const active=selected?.type===type?selected:null;
    activeLogoBrief={inp,active,index:logoBriefRound++};
    const brief=logoDirectionBrief(inp,active,activeLogoBrief.index);
    if(!inp.name?.trim()){toast('Enter a business name first');return;}
    if(!['wordmark','lettermark','monogram','combination'].includes(type)){toast('AI directions currently support wordmark, lettermark, monogram and combination.');return;}
    dialog('AI: New logo directions',`<div class="stack"><p class="small">One optional text request. The studio builds three editable vector concepts, not PNG artwork.</p><label class="field"><span>Optional direction notes</span><textarea rows="6" maxlength="550" id="logoAINotes">${esc(brief)}</textarea></label><div class="row"><button type="button" data-lg="refreshLogoDirection">Refresh direction</button><span class="small">Free. Replaces this draft only. Generating is a separate action below.</span></div><p role="status" id="logoAIMsg">Checking saved text models. Nothing is generated yet.</p><div class="row" id="logoAIProviders"></div></div>`);
    const box=$('#logoAIProviders'),note=$('#logoAIMsg');
    try{
      const j=await fetch('/api/ai/image',{cache:'no-store'}).then(r=>r.json());
      if(!box.isConnected)return;
      const providers=Object.entries(j.providers||{}).filter(([,v])=>v.saved&&v.text);
      note.textContent=providers.length?'Choose your writing model. The request can use API credits.':'No saved provider. Use the free logo concepts, or set up your key in Settings.';
      for(const [provider,v] of providers){
        const b=document.createElement('button');b.type='button';b.textContent=(provider==='gemini'?'Gemini':'OpenAI')+' · '+v.text;
        b.onclick=async()=>{
          if(!confirm('Request three original logo directions with '+v.text+'? This can use API credits.'))return;
          const btns=[...box.querySelectorAll('button')];btns.forEach(k=>k.disabled=true);note.textContent='Preparing logo directions…';
          try{
            const r=await fetch('/api/ai/image',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'logoIdeas',provider,model:v.text,confirmed:true,recent:lastLogoForms,logoType:type,brand:inp.name,letters:inp.letters,industry:inp.industry,notes:$('#logoAINotes').value})});
            const j=await r.json();if(!r.ok||!j.ok)throw Error(j.error?.message||'Logo direction request failed.');
            if(!box.isConnected||ls()!==L0||JSON.stringify(L0.input)!==JSON.stringify(inp))return;
            const results=Lg().customDirections(inp,j.concepts);
            if(results.length!==3)throw Error('The provider did not return three usable concepts.');
            L0.history=[L0.concepts,...(L0.history||[])].filter(x=>x.length).slice(0,8);
            L0.concepts=results;L0.selected=0;lastLogoForms=results.map(x=>x.directionForm);
            editing=false;mocks={};undo=[];save();$('#dialog').close();render();
          }catch(e){note.textContent=e.message+' Your current designs are unchanged. Generate 3 concepts does not use the API.';}finally{btns.forEach(k=>k.disabled=false);}
        };
        box.append(b);
      }
    }catch{if(note.isConnected)note.textContent='Could not check providers. Free concepts still work.';}
  }
  function generate(more) {
    const L0 = ls();
    if(!L0.input.name?.trim()){toast('Enter a business name first');return;}
    if (more && L0.concepts.length) { L0.history.unshift(L0.concepts.map((c) => JSON.parse(JSON.stringify(c)))); L0.history = L0.history.slice(0, 8); }
    const next = Lg().concepts({ ...L0.input, refined:true, seed: (L0.history.length || 0) }, more ? L0.shown : [], CONCEPT_COUNT);
    if (!next.length) { toast('No more distinct concepts for this input — try another type or construction'); return; }
    L0.concepts = next; L0.selected = 0; L0.shown = [...new Set([...(L0.shown || []), ...next.map(Lg().sig)])];
    undo = []; mocks = {}; editing = false; save(); render();
  }
  async function runBatch(n) {
    const L0 = ls(), all = Lg().batch({ ...L0.input }, n * 2); // extra pool so removed near-duplicates are replaced
    batchRun = { cancel: false }; L0.batch = []; render();
    const grid = $('#lgBatch'), prog = $('#lgProgress'), st = $('#lgBatchStatus'), hashes = [];
    prog.style.display = ''; let removed = 0;
    for (let i = 0; i < all.length; i++) {
      if (L0.batch.length >= n) break;
      if (batchRun.cancel) { st.textContent = `Cancelled after ${L0.batch.length} candidates`; break; }
      // visual near-duplicate check on a tiny render
      const d = docOf(all[i]), c = await S.toCanvas({ ...d, bg: '#ffffff' }, 16 / Math.max(d.w, d.h)), px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      const h = []; for (let p = 0; p < px.length; p += 4) h.push((px[p] + px[p + 1] + px[p + 2]) / 3 > 180 ? 0 : 1);
      if (hashes.some((o) => o.length === h.length && o.reduce((a, v, j) => a + (v !== h[j]), 0) < h.length * 0.04 && L0.batch[hashes.indexOf(o)].palette === all[i].palette)) { removed++; continue; }
      hashes.push(h); L0.batch.push(all[i]);
      grid.insertAdjacentHTML('beforeend', batchTile(all[i], L0.batch.length - 1));
      prog.value = Math.round((L0.batch.length / n) * 100); st.textContent = `${L0.batch.length}/${n} · ${removed} near-duplicates removed`;
      await new Promise((r) => setTimeout(r, 0));
    }
    batchRun = null; save(); prog.style.display = 'none';
    const cancelBtn = document.querySelector('[data-lg="cancel"]'); if (cancelBtn) cancelBtn.disabled = true;
  }
  function saveRevision() {
    const L0 = ls(), s = sel();
    let p = current();
    if (!p || !p.config.logoStudio) {
      p = { id: uid(), created: date(), updated: date(), config: { ...structuredClone(defaults), category: 'logo', brand: s.name }, versions: [], canva: '' };
      state.products.push(p); state.selectedProduct = p.id;
    }
    const cfgBackup = state.config;
    state.config = { ...p.config, brand: s.name, logoStudio: structuredClone(L0) };
    snapshot(p);
    p.versions[p.versions.length - 1].label = Lg().describe(s);
    state.config = cfgBackup; const saved=save(); render(); if(saved)toast('Revision saved — reopen it any time from the Library');
  }

  document.addEventListener('input', (e) => {
    const t = e.target;
    if(t.dataset.lgCustom){
      const draft=Object.fromEntries(Array.from(document.querySelectorAll('[data-lg-custom]'),f=>[f.dataset.lgCustom,f.value.trim()]));
      if(Object.values(draft).every(v=>/^#[0-9a-f]{6}$/i.test(v)))$('#lgCustomPreview').innerHTML=paletteSwatches(draft);
      $('#lgCustomMsg').textContent='Custom colors are only applied when you select Apply custom palette.';
    }
    if (t.dataset.lgInput) {
      const L0 = ls(), k=t.dataset.lgInput;
      if(k==='palette'){if(t.value!=='custom')applyStartingPalette(t.value,null,'[data-lg-input="palette"]');return;}
      if(k==='name'&&L0.input.name==='TERRAFOLD'&&L0.input.letters==='TF'&&!L0.concepts.length&&t.value!=='TERRAFOLD'){
        L0.input.letters='';const field=$('[data-lg-input="letters"]');if(field)field.value='';
      }
      L0.input[k]=t.value;refreshStart(L0.input,k);save();
    }
    if (t.dataset.lgRange && sel()) { setSel(Lg().change(sel(), { [t.dataset.lgRange]: +t.value }), false); refreshStage(); }
    if (t.dataset.lgColor && sel()) { const s = sel(); setSel({ ...s, colors: { ...(s.colors || {}), [t.dataset.lgColor]: t.value }, overrides: stripColor(s.overrides, t.dataset.lgColor) }, false); refreshStage(); }
  });
  // colour overrides from the quick controls replace manual colour edits of that role
  function stripColor(ov, role) {
    const out = {}; for (const [k, v] of Object.entries(ov || {})) { const o = { ...v }; const isLetter = /^(letters|letter-|glyph-|name)/.test(k), isSym = /^(frame|symbol|icon-|fold-a|arch|abs-)/.test(k);
      if ((role === 'letter' && isLetter) || (role === 'symbol' && isSym) || (role === 'accent' && !isLetter && !isSym)) { delete o.fill; delete o.color; delete o.stroke; }
      if (Object.keys(o).length) out[k] = o; } return out;
  }
  let stageTimer;
  function refreshStage() { clearTimeout(stageTimer); stageTimer = setTimeout(() => { if (!editing) render(); }, 180); }
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.lgSelect && sel()) { setSel(Lg().change(sel(), { [t.dataset.lgSelect]: t.value })); render(); }
    if (t.hasAttribute('data-lg-letters') && sel()) { const v = t.value.trim(); if (!v) return; setSel(Lg().change(sel(), { letters: v })); ls().input.letters = v; render(); }
  });
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-lg],[data-lg-set]'); if (!b) return;
    const L0 = ls(), a = b.dataset.lg;
    if(a==='choosePreset'){applyStartingPalette(b.dataset.value,null,'[data-lg="choosePreset"][data-value="'+b.dataset.value+'"]');return;}
    if(a==='applyCustomPalette'){
      const draft=Object.fromEntries(Array.from(document.querySelectorAll('[data-lg-custom]'),f=>[f.dataset.lgCustom,f.value.trim()]));
      if(!applyStartingPalette('custom',draft,'[data-lg="applyCustomPalette"]'))$('#lgCustomMsg').textContent='Enter valid #RRGGBB colors and choose an ink/background combination with at least 4.5:1 contrast. Nothing changed.';
      return;
    }
    if (b.dataset.lgSet) { const k = b.dataset.lgSet, val = k === 'palette' ? +b.dataset.value : b.dataset.value || (k === 'symbol' ? null : b.dataset.value); let patch = { [k]: val };
      if (k === 'construction') patch.frame = Lg().framesFor(val).find((f) => f === sel().frame) || (val === 'integrated' && Lg().guidance(sel()).folded ? 'folded' : Lg().framesFor(val)[0]);
      if(k==='palette'){applyStartingPalette(b.dataset.value,null,'[data-lg-set="palette"][data-value="'+b.dataset.value+'"]');return;}
      setSel(Lg().change(sel(), patch)); render(); return; }
    if (a === 'generate') generate(false);
    else if(a==='customAI')customLogo();
    else if(a==='newBrief')newLogoBrief();
    else if(a==='refreshLogoDirection'&&activeLogoBrief){const f=$('#logoAINotes');if(f){const {inp,active}=activeLogoBrief;f.value=logoDirectionBrief(inp,active,++activeLogoBrief.index);f.focus({preventScroll:true});}}
    else if(a==='copyBrief'){const field=$('#customLogoBrief');try{await navigator.clipboard.writeText(field.value);toast('Logo brief copied.');}catch{field.select();}}
    else if (a === 'more') generate(true);
    else if (a === 'creativeArt') {
      const selected=sel();if(!selected)return;
      photoDialog(p=>{
        if(sel()!==selected)return;
        const d=docOf(selected),w=Math.round(d.w*.46),h=Math.round(d.h*.46);
        d.layers.push({type:'image',key:'creative-'+uid(),name:'Optional image layer',src:p.src,iw:p.iw,ih:p.ih,x:(d.w-w)/2,y:(d.h-h)/2,w,h});
        setSel(Lg().absorb(selected,d));editing=true;save();render();
      },{title:'Logo artwork layer',openAI:true,brief:style=>Studio.editorialImageBrief({brand:selected.name,headline:selected.type||'brand identity',customVisualInstruction:selected.keywords||selected.style},'logo',style)});
    }
    else if (a === 'select') { const n=+b.dataset.index;if(!L0.concepts[n])return;if(n!==L0.selected)undo=[];L0.selected=n;mocks={};editing=false;save();rerenderFocus('.lg-pick[data-index="'+n+'"]'); }
    else if (a === 'edit') { const n=+b.dataset.index;if(!L0.concepts[n])return;if(n!==L0.selected)undo=[];L0.selected=n; editing = true; save(); render(); $('#lgEditor')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (a === 'restore') { const c = L0.history[+b.dataset.h][+b.dataset.c]; L0.history.unshift(L0.concepts); L0.concepts = [JSON.parse(JSON.stringify(c)), ...L0.concepts.filter((x) => Lg().sig(x) !== Lg().sig(c))].slice(0, CONCEPT_COUNT); L0.selected = 0; save(); render(); }
    else if (a === 'undo') { const prev=undo.pop();if(prev){L0.concepts[L0.selected]=JSON.parse(prev.spec);if(prev.restore){L0.input.palette=prev.restore.palette;if(prev.restore.customPalette)L0.input.customPalette=prev.restore.customPalette;else delete L0.input.customPalette;}mocks={};save();rerenderFocus('[data-lg="undo"]');} }
    else if (a === 'reset') { if (confirm('Remove your manual edits from this concept?')) { setSel({ ...sel(), overrides: {}, extras: [], colors: {}, layerOrder: [] }); render(); } }
    else if (a === 'save') saveRevision();
    else if (a === 'batch') runBatch(+$('#lgBatchN').value);
    else if (a === 'cancel') { if (batchRun) batchRun.cancel = true; }
    else if (a === 'useBatch') { L0.concepts[L0.selected] = JSON.parse(JSON.stringify(L0.batch[+b.dataset.index])); mocks = {}; save(); render(); }
    else if (a === 'retry') { const i = +b.dataset.index, cur = L0.batch[i], pool = Lg().candidates(L0.input).filter((c) => !L0.batch.some((x) => Lg().sig(x) === Lg().sig(c))); if (pool[0]) { const { score, ...sp } = pool[0]; L0.batch[i] = { ...sp, overrides: {}, extras: [] }; save(); render(); document.querySelector('.lg-adv')?.setAttribute('open', ''); } else toast('No more distinct candidates'); }
    else if (a === 'useRef') { L0.concepts[L0.selected] = refSpec(b.dataset.frame); mocks = {}; save(); render(); }
    else if (a === 'liveMockups' && sel()) {
      const spec = sel();
      try {
        const selected = L0.selected;
        const active = masterSvg(spec, docOf(spec));
        sessionStorage.removeItem('signaldesk-live-logo-variations');
        sessionStorage.setItem('signaldesk-live-logo', active);
        try {
          const items = L0.concepts.slice(0, 12).map((concept, i) => ({
            label: (i + 1) + ' · ' + Lg().describe(concept),
            svg: i === selected ? active : masterSvg(concept, docOf(concept)),
          }));
          sessionStorage.setItem('signaldesk-live-logo-variations', JSON.stringify({ items, selected }));
        } catch {
          toast('The selected logo will open. Other concepts are too large to carry over.');
        }
      } catch {
        toast('Could not carry your logo over. Export it and upload it in Mockup Studio.');
        return;
      }
      location.href = 'live-mockups.html?from=logo';
    }
    else if (a === 'mockups') { b.disabled = true; b.textContent = 'Rendering…'; await renderMocks(); b.disabled = false; b.textContent = 'Re-render with this revision'; }
    else if (a === 'dlMock') mocks[b.dataset.k].toBlob((bl) => download(`${slug(sel().name)}-${b.dataset.k}.png`, bl, 'image/png'));
    else if (a === 'dlVariant') { const s = sel(); download(`${slug(s.name)}-${b.dataset.k}.svg`, Studio.svg(Lg().variants(s, docOf(s))[b.dataset.k], { embedFonts: true }), 'image/svg+xml'); }
    else if (a === 'exportSvg') { const s = sel(); download(`${slug(s.name)}-logo.svg`, masterSvg(s, docOf(s), bgChoice()), 'image/svg+xml'); }
    else if (a === 'exportPng') { const s = sel(); download(`${slug(s.name)}-logo-transparent.png`, new Blob([await pngBytes(docOf(s), null)], { type: 'image/png' }), 'image/png'); }
    else if (a === 'exportBgPng') { const s = sel(); download(`${slug(s.name)}-logo.png`, new Blob([await pngBytes(docOf(s), bgChoice())], { type: 'image/png' }), 'image/png'); }
    else if (a === 'exportJpg') { const s = sel(); download(`${slug(s.name)}-logo.jpg`, new Blob([await pngBytes(docOf(s), bgChoice() || '#ffffff', 960, 'image/jpeg')], { type: 'image/jpeg' }), 'image/jpeg'); }
    else if (a === 'kit') { b.disabled = true; const t = b.textContent; b.textContent = 'Packing…'; try { await kit(b); } finally { b.disabled = false; b.textContent = t; } }
  });

  root.LogoUI = { view, mounted, state: ls, open: (logoState) => { state.logo = structuredClone(logoState); undo = []; mocks = {}; editing = false; } };
})(typeof window !== 'undefined' ? window : globalThis);
