/* Signaldesk Studio — asset pack importer.
 * Turns a ZIP of SVG/PNG/JPG artwork (e.g. Signaldesk_Claude_Code_Pack.zip) into
 * editable presets: SVG text becomes editable text layers, simple SVG shapes
 * (rect, circle, ellipse, polygon, line) become editable shapes, and remaining
 * vector paths are kept as one replaceable image layer. PNG/JPG files become
 * replaceable image layers on a transparent canvas.
 */
(function (root) {
  'use strict';
  const S = root.Studio;
  const num = (v, d = 0) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
  const hex = (c) => { if (!c) return null; c = c.trim(); if (/^#[0-9a-f]{6}$/i.test(c)) return c.toLowerCase(); if (/^#[0-9a-f]{3}$/i.test(c)) return '#' + c.slice(1).split('').map((x) => x + x).join('').toLowerCase(); return null; };
  const style = (el, k) => { const m = new RegExp(`(?:^|;)\\s*${k}\\s*:\\s*([^;]+)`).exec(el.getAttribute('style') || ''); return (m && m[1].trim()) || el.getAttribute(k); };
  const rasterize = (svgText, w, h) => new Promise((ok) => {
    const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/png')); };
    im.onerror = () => ok(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);
  });
  async function svgToDoc(text, name) {
    const dom = new DOMParser().parseFromString(text, 'image/svg+xml'), svg = dom.documentElement;
    if (!svg || svg.nodeName.toLowerCase() !== 'svg') throw new Error(name + ' is not a valid SVG');
    const vb = (svg.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
    let w = num(svg.getAttribute('width'), vb[2] || 1000), h = num(svg.getAttribute('height'), vb[3] || 1000);
    if (vb.length === 4 && vb[2]) { w = vb[2]; h = vb[3]; }
    const k = Math.max(1, 1500 / Math.max(w, h)), layers = [], lift = [];
    const free = (el) => { for (let p = el; p && p !== svg; p = p.parentElement) if (p.getAttribute('transform') || p.nodeName === 'clipPath' || p.nodeName === 'mask' || p.nodeName === 'defs') return false; return true; };
    for (const el of svg.querySelectorAll('rect,circle,ellipse,polygon,line')) {
      if (!free(el)) continue;
      const fill = hex(style(el, 'fill')), stroke = hex(style(el, 'stroke')), sw = num(style(el, 'stroke-width'), 1) * k;
      if (!fill && !stroke && el.nodeName !== 'line') continue;
      const base = { id: S.lid(), name: el.getAttribute('id') || el.nodeName, fill: fill || null, stroke: stroke || undefined, sw: stroke ? sw : undefined, opacity: num(style(el, 'opacity'), 1) < 1 ? num(style(el, 'opacity')) : undefined };
      if (el.nodeName === 'rect') layers.push({ ...base, type: 'rect', x: num(el.getAttribute('x')) * k, y: num(el.getAttribute('y')) * k, w: num(el.getAttribute('width')) * k, h: num(el.getAttribute('height')) * k, radius: num(el.getAttribute('rx')) * k });
      else if (el.nodeName === 'circle') { const r = num(el.getAttribute('r')) * k; layers.push({ ...base, type: 'ellipse', x: num(el.getAttribute('cx')) * k - r, y: num(el.getAttribute('cy')) * k - r, w: r * 2, h: r * 2 }); }
      else if (el.nodeName === 'ellipse') { const rx = num(el.getAttribute('rx')) * k, ry = num(el.getAttribute('ry')) * k; layers.push({ ...base, type: 'ellipse', x: num(el.getAttribute('cx')) * k - rx, y: num(el.getAttribute('cy')) * k - ry, w: rx * 2, h: ry * 2 }); }
      else if (el.nodeName === 'line') layers.push({ ...base, type: 'line', fill: undefined, stroke: stroke || '#111111', sw, x: num(el.getAttribute('x1')) * k, y: num(el.getAttribute('y1')) * k, w: (num(el.getAttribute('x2')) - num(el.getAttribute('x1'))) * k, h: (num(el.getAttribute('y2')) - num(el.getAttribute('y1'))) * k });
      else { const pts = (el.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number); const xs = pts.filter((_, i) => i % 2 === 0), ys = pts.filter((_, i) => i % 2 === 1);
        if (xs.length < 3) continue; const x0 = Math.min(...xs), y0 = Math.min(...ys), bw = Math.max(...xs) - x0 || 1, bh = Math.max(...ys) - y0 || 1;
        layers.push({ ...base, type: 'poly', x: x0 * k, y: y0 * k, w: bw * k, h: bh * k, pts: xs.map((x, i) => [S.round((x - x0) / bw, 4), S.round((ys[i] - y0) / bh, 4)]) }); }
      lift.push(el);
    }
    const texts = [];
    for (const el of svg.querySelectorAll('text')) {
      if (!free(el)) continue;
      const size = num(style(el, 'font-size'), 32) * k, anchor = style(el, 'text-anchor') || 'start', content = [...el.querySelectorAll('tspan')].map((t) => t.textContent).join('\n') || el.textContent;
      const x = num(el.getAttribute('x')) * k, y = num(el.getAttribute('y')) * k, est = Math.max(...content.split('\n').map((t) => t.length)) * size * 0.62;
      texts.push({ id: S.lid(), type: 'text', name: content.slice(0, 24), text: content.trim(), font: (style(el, 'font-family') || 'Inter').split(',')[0].replace(/['"]/g, '').trim(), size, weight: num(style(el, 'font-weight'), 400) || (style(el, 'font-weight') === 'bold' ? 700 : 400),
        color: hex(style(el, 'fill')) || '#111111', align: anchor === 'middle' ? 'center' : anchor === 'end' ? 'right' : 'left', lh: 1.15, ls: num(style(el, 'letter-spacing')) * k,
        x: anchor === 'middle' ? x - est / 2 : anchor === 'end' ? x - est : x, y: y - size * 0.85, w: est * 1.1, h: size * 1.25 * content.split('\n').length });
      lift.push(el);
    }
    lift.forEach((el) => el.remove());
    const rest = new XMLSerializer().serializeToString(svg);
    const hasArt = svg.querySelector('path,image,polyline,use,g *');
    const art = hasArt ? await rasterize(rest, w * k, h * k) : null;
    const all = [...(art ? [{ id: S.lid(), type: 'image', name: 'Illustration (replaceable)', src: art, x: 0, y: 0, w: w * k, h: h * k, iw: w * k, ih: h * k }] : []), ...layers, ...texts];
    return { w: Math.round(w * k), h: Math.round(h * k), bg: null, name, layers: all };
  }
  async function imageToDoc(bytes, type, name) {
    let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    const src = `data:${type};base64,${btoa(bin)}`;
    const im = await new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });
    const k = Math.min(1, 1800 / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
    return { w, h, bg: null, name, layers: [{ id: S.lid(), type: 'image', name: name + ' (replaceable)', src, x: 0, y: 0, w, h, iw: im.naturalWidth, ih: im.naturalHeight }] };
  }
  const guessCategory = (n) => (/gym|fitness|lift|iron/i.test(n) ? 'tshirt' : /logo|mark|monogram/i.test(n) ? 'logo' : /social|post|story/i.test(n) ? 'social' : 'quote');
  async function importPack(buf) {
    const zip = await S.unzip(buf), presets = [], skipped = [];
    for (const name of Object.keys(zip).sort()) {
      if (/(^|\/)(__MACOSX|\.)/.test(name) || name.endsWith('/')) continue;
      const base = name.split('/').pop().replace(/\.[^.]+$/, ''), ext = name.split('.').pop().toLowerCase();
      try {
        if (ext === 'svg') presets.push({ id: S.lid('a'), name: base, file: name, category: guessCategory(name), doc: await svgToDoc(new TextDecoder().decode(await zip[name]()), base) });
        else if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
          const isOverview = /overview/i.test(name);
          const doc = await imageToDoc(await zip[name](), ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg', base);
          presets.push({ id: S.lid('a'), name: base, file: name, category: isOverview ? 'reference' : guessCategory(name), doc, reference: isOverview });
        } else skipped.push(name);
      } catch (e) { skipped.push(name + ' (' + e.message + ')'); }
    }
    return { presets, skipped };
  }
  S.importPack = importPack;
  S.svgToDoc = svgToDoc;
})(typeof window !== 'undefined' ? window : globalThis);
