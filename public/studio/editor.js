/* Signaldesk Studio — in-app layer editor.
 * Click a layer to select it, drag to move, drag the corner handle to resize,
 * and change text, fonts, colours, size, rotation and order in the side panel.
 */
(function (root) {
  'use strict';
  const S = root.Studio;
  const esc = (s) => S.escXml(s);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const solid = (f, fallback = '#888888') => (typeof f === 'string' && S.isHex(f) ? f : f && f.stops ? f.stops[0][1] : fallback);

  function mount(host, initial, opts = {}) {
    let doc = clone(initial), sel = null, history = [], future = [], dragging = null, activeInput=null, bgCapture=false;
    let currentPal=opts.palette||S.PALETTES[0];
    host.innerHTML = `<div class="sd-editor">
      <div class="sd-toolbar" role="toolbar" aria-label="Design tools">
        <button type="button" data-ed="text">＋ Text</button><button type="button" data-ed="rect">▭ Shape</button><button type="button" data-ed="circle">◯ Circle</button>
        <button type="button" data-ed="icon">✦ Icon</button>${S.localAssetKit?'<button type="button" data-ed="local-assets">Free vectors</button>':''}<button type="button" data-ed="photo">🖼 Photo</button>
        <label class="sd-bg">Background <input type="color" data-ed="bg"></label>
        <label class="sd-bg">Palette <select data-ed="palette"><option value="">Change all colours…</option>${S.PALETTES.map((p, i) => `<option value="${i}">${p.name}</option>`).join('')}</select></label>
        <button type="button" data-ed="undo" title="Undo (Ctrl/Cmd+Z)" disabled>↶ Undo</button><button type="button" data-ed="redo" title="Redo (Ctrl/Cmd+Shift+Z)" disabled>↷ Redo</button><button type="button" data-ed="reset">Reset</button><button type="button" class="primary" data-ed="done">✓ Done</button>
      </div>
      <div class="sd-body"><div class="sd-canvas" tabindex="0" aria-label="Design canvas. Click a layer to select it; arrow keys move it."></div><aside class="sd-panel"></aside></div>
    </div>`;
    const canvas = host.querySelector('.sd-canvas'), panel = host.querySelector('.sd-panel');
    const undoBtn=host.querySelector('[data-ed="undo"]'),redoBtn=host.querySelector('[data-ed="redo"]');
    const updateHistory=()=>{undoBtn.disabled=!history.length;redoBtn.disabled=!future.length;};
    const frame=()=>({doc:clone(doc),selection:sel,palette:currentPal,context:opts.historyContext?.()});
    const commit=()=>{updateHistory();opts.onChange?.(clone(doc));};
    const snapshot=()=>{history.push(frame());if(history.length>40)history.shift();future=[];updateHistory();};
    const layer = () => doc.layers.find((l) => l.id === sel);

    function draw() { drawCanvas(); drawPanel(); }
    function drawCanvas() {
      canvas.innerHTML = S.svg(doc, { ids: true, cls: 'sd-svg' });
      const svg = canvas.querySelector('svg');
      svg.style.background = doc.bg ? '' : 'repeating-conic-gradient(#e7e7e7 0% 25%, #ffffff 0% 50%) 50% / 24px 24px';
      const l = layer();
      if (l) {
        const ns = 'http://www.w3.org/2000/svg', k = doc.w / Math.max(svg.getBoundingClientRect().width || doc.w, 1);
        const box = document.createElementNS(ns, 'rect');
        const bx = Math.min(l.x, l.x + l.w), by = Math.min(l.y, l.y + l.h);
        Object.entries({ x: bx, y: by, width: Math.abs(l.w) || 1, height: Math.abs(l.h) || 1, fill: 'none', stroke: '#2563eb', 'stroke-width': 2 * k, 'stroke-dasharray': `${6 * k} ${4 * k}`, 'pointer-events': 'none' }).forEach(([a, v]) => box.setAttribute(a, v));
        if (l.rot) box.setAttribute('transform', `rotate(${l.rot} ${l.x + l.w / 2} ${l.y + l.h / 2})`);
        const h = document.createElementNS(ns, 'rect'), hs = 14 * k;
        Object.entries({ x: bx + Math.abs(l.w) - hs / 2, y: by + Math.abs(l.h) - hs / 2, width: hs, height: hs, fill: '#ffffff', stroke: '#2563eb', 'stroke-width': 2 * k, class: 'sd-handle', style: 'cursor:nwse-resize' }).forEach(([a, v]) => h.setAttribute(a, v));
        svg.append(box, h);
      }
    }
    function point(ev) {
      const svg = canvas.querySelector('svg'), r = svg.getBoundingClientRect();
      return { x: ((ev.clientX - r.left) / r.width) * doc.w, y: ((ev.clientY - r.top) / r.height) * doc.h };
    }
    canvas.addEventListener('pointerdown', (ev) => {
      const target = ev.target.closest('[data-id], .sd-handle');
      const p = point(ev);
      if (target && target.classList.contains('sd-handle') && layer()) {
        dragging = { mode: 'resize', start: p, orig: clone(layer()), captured:false };
      } else if (target && target.dataset.id) {
        sel = target.dataset.id;
        const l = layer();
        if (l && !l.locked) { dragging = { mode: 'move', start: p, orig: clone(l), captured:false }; }
      } else { sel = null; }
      canvas.setPointerCapture(ev.pointerId);
      canvas.focus({ preventScroll: true });
      draw();
    });
    canvas.addEventListener('pointermove', (ev) => {
      if (!dragging) return;
      const p = point(ev), l = layer(), o = dragging.orig, dx = p.x - dragging.start.x, dy = p.y - dragging.start.y;
      if (!l || (!dragging.captured&&Math.abs(dx)+Math.abs(dy)<1)) return;
      if(!dragging.captured){snapshot();dragging.captured=true;}
      if (dragging.mode === 'move') { l.x = Math.round(o.x + dx); l.y = Math.round(o.y + dy); }
      else {
        const nw = Math.max(8, o.w + dx), nh = Math.max(8, o.h + dy);
        if (l.type === 'text') { l.w = Math.round(nw); l.h = Math.round(nh); }
        else if (ev.shiftKey || l.type === 'image') { const k = Math.max(nw / o.w, nh / o.h); l.w = Math.round(o.w * k); l.h = Math.round(o.h * k); }
        else { l.w = Math.round(nw); l.h = Math.round(nh); }
      }
      drawCanvas();
    });
    const endDrag=()=>{if(dragging){const changed=dragging.captured;dragging=null;drawPanel();if(changed)commit();}};
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('keydown', (ev) => {
      const l = layer();
      if ((ev.ctrlKey||ev.metaKey)&&['z','y'].includes(ev.key.toLowerCase())){ev.preventDefault();if(ev.key.toLowerCase()==='y'||ev.shiftKey)redo();else undo();return;}
      if (!l) return;
      const step = ev.shiftKey ? 10 : 1, moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (moves[ev.key]) { ev.preventDefault(); snapshot(); l.x += moves[ev.key][0]; l.y += moves[ev.key][1]; draw(); commit(); }
      if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); remove(); }
    });

    function field(label, html) { return `<label class="sd-field"><span>${label}</span>${html}</label>`; }
    function drawPanel() {
      const l = layer();
      const list = `<div class="sd-layers"><b>Layers</b><ol>${[...doc.layers].reverse().map((x) => `<li><button type="button" data-pick="${x.id}" class="${x.id === sel ? 'on' : ''}">${{ text: 'T', rect: '▭', ellipse: '◯', poly: '△', line: '／', image: '🖼' }[x.type] || '•'} ${esc((x.name || x.type).slice(0, 26))}</button></li>`).join('')}</ol></div>`;
      if (!l) { panel.innerHTML = `<p class="sd-hint">Select a layer on the design or in the list to edit it. Drag to move; drag the blue corner to resize (Shift keeps proportions).</p>${list}`; return; }
      const fonts = S.FONT_FAMILIES.map((f) => `<option ${f === l.font ? 'selected' : ''}>${esc(f)}</option>`).join('');
      let props = '';
      if (l.type === 'text') props = field('Text', `<textarea data-p="text" rows="3">${esc(l.text)}</textarea>`) +
        field('Font', `<select data-p="font">${fonts}</select>`) +
        `<div class="sd-row">${field('Size', `<input type="number" min="4" max="1200" data-p="size" value="${Math.round(l.size)}">`)}${field('Weight', `<select data-p="weight">${[400, 500, 600, 700, 800, 900].map((w) => `<option ${+l.weight === w ? 'selected' : ''}>${w}</option>`).join('')}</select>`)}</div>` +
        `<div class="sd-row">${field('Colour', `<input type="color" data-p="color" value="${solid(l.color)}">`)}${field('Align', `<select data-p="align">${['left', 'center', 'right'].map((a) => `<option ${l.align === a ? 'selected' : ''}>${a}</option>`).join('')}</select>`)}</div>` +
        `<div class="sd-row">${field('Letter spacing', `<input type="number" step="0.5" data-p="ls" value="${l.ls || 0}">`)}${field('Line height', `<input type="number" step="0.05" min="0.6" max="3" data-p="lh" value="${l.lh || 1.15}">`)}</div>`;
      else if (l.type === 'image') props = `<button type="button" data-ed="replace">Replace photo</button><button type="button" data-ed="cutout">✂ Remove background…</button>` + field('Shape', `<select data-p="shape"><option value="">Rectangle</option><option value="ellipse" ${l.shape === 'ellipse' ? 'selected' : ''}>Circle</option></select>`) +
        field('Corner radius', `<input type="number" min="0" data-p="radius" value="${Math.round(l.radius || 0)}">`) + (l.credit ? `<p class="sd-hint">${esc(l.credit)}</p>` : '');
      else if (l.type === 'line') props = `<div class="sd-row">${field('Colour', `<input type="color" data-p="stroke" value="${solid(l.stroke)}">`)}${field('Width', `<input type="number" min="1" data-p="sw" value="${Math.round(l.sw || 2)}">`)}</div>`;
      else props = `<div class="sd-row">${field(l.fill && l.fill.stops ? 'Gradient start' : 'Fill', `<input type="color" data-p="fill" value="${solid(l.fill, '#ffffff')}">`)}${l.fill && l.fill.stops ? field('Gradient end', `<input type="color" data-p="fill2" value="${solid({ stops: [[0, l.fill.stops[l.fill.stops.length - 1][1]]] })}">`) : field('Outline', `<input type="color" data-p="stroke" value="${solid(l.stroke, '#000000')}">`)}</div>` +
        (l.assetKit==='lucide' ? field('Outline width', `<input type="number" min="1" data-p="sw" value="${Math.round(l.sw||2)}">`) : '') +
        (l.type === 'rect' ? field('Corner radius', `<input type="number" min="0" data-p="radius" value="${Math.round(l.radius || 0)}">`) : '') +
        `<label class="sd-check"><input type="checkbox" data-p="nofill" ${l.fill ? '' : 'checked'}> No fill</label>`;
      panel.innerHTML = `<div class="sd-props"><b>${esc(l.name || l.type)}</b>${props}
        <div class="sd-row">${['x', 'y', 'w', 'h'].map((k) => field(k.toUpperCase(), `<input type="number" data-p="${k}" value="${Math.round(l[k])}">`)).join('')}</div>
        <div class="sd-row">${field('Rotate °', `<input type="number" data-p="rot" value="${Math.round(l.rot || 0)}">`)}${field('Opacity %', `<input type="number" min="0" max="100" data-p="opacity" value="${Math.round((l.opacity ?? 1) * 100)}">`)}</div>
        <div class="sd-actions"><button type="button" data-ed="front" title="Bring forward">⬆ Forward</button><button type="button" data-ed="back" title="Send backward">⬇ Back</button><button type="button" data-ed="dup">⧉ Duplicate</button><button type="button" class="danger" data-ed="delete">✕ Delete</button></div></div>${list}`;
    }
    panel.addEventListener('focusout',ev=>{if(activeInput===ev.target)activeInput=null;});
    panel.addEventListener('input', (ev) => {
      const k = ev.target.dataset.p, l = layer();
      if (!k || !l) return;
      let v = ev.target.type === 'number' ? parseFloat(ev.target.value) : ev.target.value;
      if (ev.target.type === 'number' && !Number.isFinite(v)) return;
      if(activeInput!==ev.target){snapshot();activeInput=ev.target;}
      if (k === 'opacity') l.opacity = Math.max(0, Math.min(1, v / 100));
      else if (k === 'fill') l.fill = l.fill && l.fill.stops ? { ...l.fill, stops: [[0, v], ...l.fill.stops.slice(1)] } : v;
      else if (k === 'fill2') l.fill = { ...l.fill, stops: [...l.fill.stops.slice(0, -1), [1, v]] };
      else if (k === 'nofill') l.fill = ev.target.checked ? null : '#cccccc';
      else if (k === 'weight') l.weight = +v;
      else if (k === 'shape') l.shape = v || undefined;
      else l[k] = v;
      if (k === 'text') l.name = String(v).slice(0, 24) || 'Text';
      drawCanvas(); commit();
      if (k === 'nofill' || k === 'shape') drawPanel();
    });
    panel.addEventListener('click', (ev) => { const b = ev.target.closest('[data-pick]'); if (b) { sel = b.dataset.pick; draw(); } });
    host.addEventListener('click', (ev) => {
      const b = ev.target.closest('button[data-ed]');
      if (!b) return;
      const a = b.dataset.ed, m = Math.min(doc.w, doc.h);
      const add = (l) => { snapshot(); doc.layers.push(l); sel = l.id; draw(); commit(); };
      if (a === 'text') add(S.L.text('Your text here', doc.w * 0.1, doc.h * 0.4, doc.w * 0.8, m * 0.12, { size: Math.round(m * 0.07), font: S.FONT_PAIRS[0].h, weight: 700, color: '#111111', name: 'Text' }));
      else if (a === 'rect') add(S.L.rect(doc.w * 0.35, doc.h * 0.35, m * 0.3, m * 0.3, '#2563eb', { radius: m * 0.03, name: 'Rectangle' }));
      else if (a === 'circle') add(S.L.circle(doc.w / 2, doc.h / 2, m * 0.15, '#f59e0b', { name: 'Circle' }));
      else if (a === 'icon') pickIcon((name) => { snapshot(); const layers = S.iconLayers(name, doc.w / 2 - m * 0.1, doc.h / 2 - m * 0.1, m * 0.2, { main: '#111111', accent: '#f59e0b', cut: typeof doc.bg === 'string' ? doc.bg : '#ffffff' }, name); doc.layers.push(...layers); sel = layers[0].id; draw(); commit(); });
      else if (a === 'local-assets') pickLocalAssets((id)=>{
        const side=m*.28,parts=S.localAssetKit.layers(id,(doc.w-side)/2,(doc.h-side)/2,side,'#263d42');
        if(!parts.length)return;snapshot();doc.layers.push(...parts);sel=parts[parts.length-1].id;draw();commit();
      });
      else if (a === 'photo' || a === 'replace') opts.onPhotoRequest && opts.onPhotoRequest((p) => {
        snapshot();
        const l = layer();
        if (a === 'replace' && l && l.type === 'image') Object.assign(l, { src: p.src, iw: p.iw, ih: p.ih, credit: p.credit });
        else { const w = m * 0.5, h = (w * p.ih) / p.iw; const n = S.L.image(p.src, doc.w / 2 - w / 2, doc.h / 2 - h / 2, w, h, { iw: p.iw, ih: p.ih, radius: m * 0.02, credit: p.credit }); doc.layers.push(n); sel = n.id; }
        draw(); commit();
      });
      else if (a === 'cutout') { const l = layer(); if (l && l.type === 'image') cutout(l); }
      else if(a==='undo')undo();
      else if(a==='redo')redo();
      else if (a === 'reset') { if (confirm('Reset this design to the generated template? Your edits to it will be lost.')) { opts.onReset && opts.onReset(); } }
      else if (a === 'done') opts.onDone && opts.onDone();
      else if (a === 'delete') remove();
      else if (a === 'dup') { const l = layer(); if (l) add({ ...clone(l), id: S.lid(), x: l.x + m * 0.03, y: l.y + m * 0.03, name: (l.name || l.type) + ' copy' }); }
      else if (a === 'front' || a === 'back') { const i = doc.layers.findIndex((l) => l.id === sel), j = a === 'front' ? i + 1 : i - 1; if (i >= 0 && j >= 0 && j < doc.layers.length) { snapshot(); [doc.layers[i], doc.layers[j]] = [doc.layers[j], doc.layers[i]]; draw(); commit(); } }
    });
    const palSel = host.querySelector('[data-ed="palette"]');
    
    palSel.addEventListener('change', () => {
      if (palSel.value === '') return;
      const next = S.PALETTES[+palSel.value];
      snapshot(); doc = S.recolor(doc, currentPal, next); currentPal = next; palSel.value = '';
      opts.onPalette?.(S.PALETTES.indexOf(next));draw();commit();
    });
    const bgInput = host.querySelector('[data-ed="bg"]');
    bgInput.value = solid(doc.bg, '#ffffff');
    bgInput.addEventListener('blur',()=>{bgCapture=false;});
    bgInput.addEventListener('input',()=>{if(!bgCapture){snapshot();bgCapture=true;}doc.bg=bgInput.value;draw();commit();});
    function remove() { const i = doc.layers.findIndex((l) => l.id === sel); if (i >= 0) { snapshot(); doc.layers.splice(i, 1); sel = null; draw(); commit(); } }
    function restore(next){
      doc=next.doc;sel=next.selection;currentPal=next.palette;
      if(!layer())sel=null;
      opts.onRestoreContext?.(next.context);
      bgInput.value=solid(doc.bg,'#ffffff');
      activeInput=null;bgCapture=false;draw();commit();
    }
    function undo(){const prev=history.pop();if(prev){future.push(frame());restore(prev);}}
    function redo(){const next=future.pop();if(next){history.push(frame());restore(next);}}
    // Optional background removal with a before/after preview before applying
    function cutout(l) {
      if (!S.removeBackground) return;
      const d = document.createElement('dialog');
      d.className = 'sd-dialog';
      d.innerHTML = `<div class="row between"><h2>Remove background</h2><button type="button" data-x aria-label="Close">×</button></div>
        <p class="small">Works best on photos with a plain or simple background. Preview first — nothing changes until you apply.</p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><figure style="margin:0"><img alt="Before" src="${esc(l.src)}" style="width:100%;max-height:300px;object-fit:contain;border-radius:10px;background:#eee"><figcaption class="small">Before</figcaption></figure>
        <figure style="margin:0"><img alt="After" data-after style="width:100%;max-height:300px;object-fit:contain;border-radius:10px;background:repeating-conic-gradient(#ddd 0 25%,#fff 0 50%) 50%/16px 16px"><figcaption class="small" data-info>Processing…</figcaption></figure></div>
        <label class="sd-field" style="margin-top:10px"><span>Strength</span><input type="range" min="8" max="110" value="40" data-tol></label>
        <div class="row" style="margin-top:12px"><button type="button" class="primary" data-apply disabled>Apply</button><button type="button" data-x>Cancel</button></div>`;
      document.body.append(d);
      let result = null, run = 0;
      const update = async () => {
        const id = ++run; d.querySelector('[data-info]').textContent = 'Processing…'; d.querySelector('[data-apply]').disabled = true;
        try { const r = await S.removeBackground(l.src, +d.querySelector('[data-tol]').value); if (id !== run) return; result = r; d.querySelector('[data-after]').src = r.src;
          d.querySelector('[data-info]').textContent = `After — ${Math.round(r.removed * 100)}% removed`; d.querySelector('[data-apply]').disabled = false; }
        catch { d.querySelector('[data-info]').textContent = 'Could not process this image'; }
      };
      d.querySelector('[data-tol]').addEventListener('change', update);
      d.querySelectorAll('[data-x]').forEach((b) => b.addEventListener('click', () => d.close()));
      d.querySelector('[data-apply]').addEventListener('click', () => { if (!result) return; snapshot(); Object.assign(l, { src: result.src, iw: result.iw, ih: result.ih, name: (l.name || 'Photo').replace(/ \(cut out\)$/, '') + ' (cut out)' }); draw(); commit(); d.close(); });
      d.addEventListener('close', () => d.remove());
      d.showModal(); update();
    }
    function pickLocalAssets(cb) {
      const kit=S.localAssetKit;if(!kit)return;
      const d=document.createElement('dialog');d.className='sd-dialog sd-asset-picker';d.setAttribute('aria-labelledby','sdLocalAssetsTitle');
      const rows=(group)=>kit.catalog.filter(x=>x.group===group).map(x=>`<button value="${esc(x.id)}" type="submit">${S.svg({w:100,h:100,bg:null,layers:kit.layers(x.id,9,9,82)},{omitAssetNotice:true})}<span>${esc(x.name)}</span></button>`).join('');
      d.innerHTML=`<form method="dialog" class="stack"><div class="row between"><h2 id="sdLocalAssetsTitle">Free vectors</h2><button type="submit" value="cancel" aria-label="Close">×</button></div><p class="small">Available offline. No key, credits, or sign-up. Each component is an editable path or shape.</p><h3>Lucide symbols</h3><div class="sd-icons">${rows('icons')}</div><small>Open-source symbols: keep the included license notices. Shared symbols are not exclusive brand marks. <a href="/licenses/lucide.txt" target="_blank" rel="noopener noreferrer">Licenses ↗</a></small><h3>Signal Desk original illustrations</h3><div class="sd-icons">${rows('people')}</div></form>`;
      document.body.append(d);d.addEventListener('close',()=>{if(kit.catalog.some(x=>x.id===d.returnValue))cb(d.returnValue);d.remove();},{once:true});d.showModal();
    }
    function pickIcon(cb) {
      const d = document.createElement('dialog');
      d.className = 'sd-dialog';
      d.innerHTML = `<form method="dialog"><div class="row between"><h2>Add an icon</h2><button value="cancel" aria-label="Close">×</button></div><div class="sd-icons">${S.ICON_NAMES.map((n) => `<button value="${n}" title="${n}">${S.svg({ w: 100, h: 100, bg: null, layers: S.iconLayers(n, 0, 0, 100, { main: '#1f2937', accent: '#f59e0b', cut: '#ffffff' }) })}<span>${n}</span></button>`).join('')}</div></form>`;
      document.body.append(d);
      d.addEventListener('close', () => { if (d.returnValue && d.returnValue !== 'cancel') cb(d.returnValue); d.remove(); });
      d.showModal();
    }
    draw();
    return { get doc() { return clone(doc); }, redraw: draw };
  }
  S.Editor = { mount };
})(typeof window !== 'undefined' ? window : globalThis);
