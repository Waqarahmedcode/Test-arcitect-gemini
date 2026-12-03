/* Signaldesk Studio — PPTX import.
 * Reads a PowerPoint file (e.g. a Canva export) back into Signaldesk layers so a
 * design edited in Canva stays editable here. Best effort: shapes, custom shapes,
 * text boxes, pictures, lines, groups and slide backgrounds are supported;
 * charts and tables are skipped.
 */
(function (root) {
  'use strict';
  const S = root.Studio;
  const EMU = 9525;
  const A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
  const P = 'http://schemas.openxmlformats.org/presentationml/2006/main';
  const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

  // ---------- unzip (stored + deflate) ----------
  async function inflate(data) {
    const ds = new DecompressionStream('deflate-raw');
    return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(ds)).arrayBuffer());
  }
  async function unzip(buf) {
    const bytes = new Uint8Array(buf), v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), out = {};
    let eocd = bytes.length - 22;
    while (eocd >= 0 && v.getUint32(eocd, true) !== 0x06054b50) eocd--;
    if (eocd < 0) throw new Error('Not a valid PPTX file');
    let p = v.getUint32(eocd + 16, true);
    const count = v.getUint16(eocd + 10, true);
    for (let i = 0; i < count; i++) {
      const method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true), nlen = v.getUint16(p + 28, true), xlen = v.getUint16(p + 30, true), clen = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
      const name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nlen));
      const lnl = v.getUint16(off + 26, true), lxl = v.getUint16(off + 28, true), start = off + 30 + lnl + lxl;
      const data = bytes.subarray(start, start + csize);
      out[name] = method === 8 ? () => inflate(data) : async () => data;
      p += 46 + nlen + xlen + clen;
    }
    return out;
  }
  const text = async (zip, name) => (zip[name] ? new TextDecoder().decode(await zip[name]()) : null);
  const xml = (s) => new DOMParser().parseFromString(s, 'application/xml');
  const kids = (el, ns, name) => (el ? [...el.children].filter((c) => c.namespaceURI === ns && c.localName === name) : []);
  const kid = (el, ns, name) => kids(el, ns, name)[0] || null;
  const desc = (el, ns, name) => (el ? el.getElementsByTagNameNS(ns, name)[0] || null : null);
  const num = (el, attr, d = 0) => (el && el.hasAttribute(attr) ? +el.getAttribute(attr) : d);
  function relPath(base, target) {
    if (target.startsWith('/')) return target.slice(1);
    const parts = base.split('/').slice(0, -1);
    for (const seg of target.split('/')) { if (seg === '..') parts.pop(); else if (seg !== '.') parts.push(seg); }
    return parts.join('/');
  }

  // ---------- colours ----------
  function themeColors(themeDoc) {
    const map = {};
    const scheme = themeDoc && desc(themeDoc, A, 'clrScheme');
    if (scheme) for (const c of scheme.children) {
      const s = kid(c, A, 'srgbClr'), sys = kid(c, A, 'sysClr');
      map[c.localName] = s ? '#' + s.getAttribute('val') : sys ? '#' + (sys.getAttribute('lastClr') || '000000') : null;
    }
    map.tx1 = map.tx1 || map.dk1; map.bg1 = map.bg1 || map.lt1; map.tx2 = map.tx2 || map.dk2; map.bg2 = map.bg2 || map.lt2;
    return map;
  }
  function color(el, theme) {
    if (!el) return null;
    let hex = null, alpha = 1;
    const s = kid(el, A, 'srgbClr') || kid(el, A, 'schemeClr') || kid(el, A, 'sysClr') || kid(el, A, 'prstClr');
    if (!s) return null;
    if (s.localName === 'srgbClr') hex = '#' + s.getAttribute('val');
    else if (s.localName === 'schemeClr') hex = theme[s.getAttribute('val')] || '#888888';
    else if (s.localName === 'sysClr') hex = '#' + (s.getAttribute('lastClr') || '000000');
    else hex = ({ black: '#000000', white: '#ffffff', red: '#ff0000', blue: '#0000ff', green: '#008000' })[s.getAttribute('val')] || '#888888';
    for (const m of s.children) {
      const val = num(m, 'val', 100000) / 100000;
      if (m.localName === 'alpha') alpha = val;
      else if (m.localName === 'lumMod') hex = S.mix('#000000', hex, val);
      else if (m.localName === 'lumOff') hex = S.mix(hex, '#ffffff', val);
      else if (m.localName === 'tint') hex = S.mix('#ffffff', hex, val);
      else if (m.localName === 'shade') hex = S.mix('#000000', hex, val);
    }
    return { hex: hex.toLowerCase(), alpha };
  }
  function fill(spPr, theme) {
    if (!spPr) return { fill: undefined };
    if (kid(spPr, A, 'noFill')) return { fill: null };
    const solid = kid(spPr, A, 'solidFill');
    if (solid) { const c = color(solid, theme); return c ? { fill: c.hex, alpha: c.alpha } : { fill: undefined }; }
    const grad = kid(spPr, A, 'gradFill');
    if (grad) {
      const stops = kids(desc(grad, A, 'gsLst'), A, 'gs').map((g) => [num(g, 'pos') / 100000, color(g, theme)?.hex || '#888888']).sort((a, b) => a[0] - b[0]);
      const ang = num(kid(grad, A, 'lin'), 'ang') / 60000;
      return stops.length ? { fill: { type: 'linear', angle: ang, stops } } : { fill: undefined };
    }
    return { fill: undefined };
  }

  // ---------- geometry ----------
  function custPoints(cust) {
    const path = desc(cust, A, 'path');
    if (!path) return null;
    const pw = num(path, 'w', 1) || 1, ph = num(path, 'h', 1) || 1, pts = [];
    let last = [0, 0];
    const pt = (el) => [num(el, 'x') / pw, num(el, 'y') / ph];
    for (const cmd of path.children) {
      const ps = kids(cmd, A, 'pt').map(pt);
      if (cmd.localName === 'moveTo' || cmd.localName === 'lnTo') { if (cmd.localName === 'moveTo' && pts.length) break; pts.push(ps[0]); last = ps[0]; }
      else if (cmd.localName === 'cubicBezTo' && ps.length === 3) {
        for (let t = 0.2; t <= 1.001; t += 0.2) {
          const u = 1 - t;
          pts.push([0, 1].map((k) => u ** 3 * last[k] + 3 * u * u * t * ps[0][k] + 3 * u * t * t * ps[1][k] + t ** 3 * ps[2][k]));
        }
        last = ps[2];
      } else if (cmd.localName === 'quadBezTo' && ps.length === 2) {
        for (let t = 0.25; t <= 1.001; t += 0.25) { const u = 1 - t; pts.push([0, 1].map((k) => u * u * last[k] + 2 * u * t * ps[0][k] + t * t * ps[1][k])); }
        last = ps[1];
      }
    }
    return pts.length >= 3 ? pts.map(([x, y]) => [S.round(Math.min(1, Math.max(0, x)), 4), S.round(Math.min(1, Math.max(0, y)), 4)]) : null;
  }
  function xfrmOf(spPr, ctx) {
    const x = spPr && kid(spPr, A, 'xfrm');
    if (!x) return null;
    const off = kid(x, A, 'off'), ext = kid(x, A, 'ext');
    const box = { x: num(off, 'x'), y: num(off, 'y'), w: num(ext, 'cx'), h: num(ext, 'cy'), rot: num(x, 'rot') / 60000, flipH: x.getAttribute('flipH') === '1', flipV: x.getAttribute('flipV') === '1' };
    return ctx.map(box);
  }

  // ---------- text ----------
  function textLayer(sp, box, theme, base) {
    const body = kid(sp, P, 'txBody');
    if (!body) return null;
    const paras = kids(body, A, 'p');
    const lines = paras.map((p) => [...p.children].filter((n) => n.localName === 'r' || n.localName === 'br' || n.localName === 'fld').map((n) => (n.localName === 'br' ? '\n' : desc(n, A, 't')?.textContent || '')).join(''));
    const content = lines.join('\n').replace(/\n+$/, '');
    if (!content.trim()) return null;
    const rPr = desc(body, A, 'rPr') || desc(body, A, 'defRPr') || desc(body, A, 'endParaRPr');
    const latin = rPr && kid(rPr, A, 'latin');
    const c = rPr && color(kid(rPr, A, 'solidFill'), theme);
    const algn = paras.map((p) => kid(p, A, 'pPr')?.getAttribute('algn')).find(Boolean);
    const spc = desc(desc(body, A, 'lnSpc'), A, 'spcPct');
    const outline = rPr && kid(rPr, A, 'ln') && kid(rPr, A, 'noFill');
    const sizePt = num(rPr, 'sz', 1800) / 100;
    return {
      id: S.lid(), type: 'text', name: content.slice(0, 24), text: content, ...box,
      font: latin?.getAttribute('typeface') || 'Inter', size: S.round((sizePt / 0.75) * base.k, 1), weight: rPr?.getAttribute('b') === '1' ? 700 : 400, italic: rPr?.getAttribute('i') === '1' || undefined,
      color: outline ? color(kid(kid(rPr, A, 'ln'), A, 'solidFill'), theme)?.hex || '#111111' : c?.hex || '#111111',
      outline: outline ? Math.max(1, (num(kid(rPr, A, 'ln'), 'w', 12700) / EMU) * base.k) : undefined,
      align: algn === 'ctr' ? 'center' : algn === 'r' ? 'right' : 'left', lh: spc ? S.round((num(spc, 'val', 100000) / 100000) * 1.2, 3) : 1.2,
      ls: rPr && rPr.hasAttribute('spc') ? S.round((num(rPr, 'spc') / 100 / 0.75) * base.k, 2) : 0, opacity: c && c.alpha < 1 ? c.alpha : undefined,
    };
  }

  // ---------- shapes ----------
  async function walk(tree, ctx, out) {
    for (const el of tree.children) {
      if (el.namespaceURI !== P) continue;
      if (el.localName === 'grpSp') {
        const g = kid(kid(el, P, 'grpSpPr'), A, 'xfrm');
        if (!g) { await walk(el, ctx, out); continue; }
        const off = kid(g, A, 'off'), ext = kid(g, A, 'ext'), chOff = kid(g, A, 'chOff'), chExt = kid(g, A, 'chExt');
        const sx = num(ext, 'cx') / (num(chExt, 'cx') || num(ext, 'cx') || 1), sy = num(ext, 'cy') / (num(chExt, 'cy') || num(ext, 'cy') || 1);
        const parent = ctx.map;
        await walk(el, { ...ctx, map: (b) => parent({ ...b, x: num(off, 'x') + (b.x - num(chOff, 'x')) * sx, y: num(off, 'y') + (b.y - num(chOff, 'y')) * sy, w: b.w * sx, h: b.h * sy }) }, out);
        continue;
      }
      const name = el.querySelector('cNvPr')?.getAttribute('name') || el.localName;
      if (el.localName === 'sp') {
        const spPr = kid(el, P, 'spPr'), b = xfrmOf(spPr, ctx);
        if (!b) continue;
        const box = { x: b.x, y: b.y, w: Math.max(b.w, 1), h: Math.max(b.h, 1), rot: b.rot || undefined };
        const f = fill(spPr, ctx.theme), ln = spPr && kid(spPr, A, 'ln');
        const stroke = ln && !kid(ln, A, 'noFill') ? color(kid(ln, A, 'solidFill'), ctx.theme)?.hex : null;
        const blip = spPr && kid(spPr, A, 'blipFill');
        if (blip) { const img = await image(blip, ctx); if (img) out.push({ id: S.lid(), type: 'image', name, ...box, ...img, shape: kid(spPr, A, 'prstGeom')?.getAttribute('prst') === 'ellipse' ? 'ellipse' : undefined }); }
        else if (f.fill !== undefined || stroke) {
          const prst = kid(spPr, A, 'prstGeom')?.getAttribute('prst'), cust = kid(spPr, A, 'custGeom');
          const base = { id: S.lid(), name, ...box, fill: f.fill ?? null, opacity: f.alpha && f.alpha < 1 ? f.alpha : undefined, stroke: stroke || undefined, sw: stroke ? Math.max(1, (num(ln, 'w', 12700) / EMU) * ctx.k) : undefined };
          if (prst === 'ellipse') out.push({ ...base, type: 'ellipse' });
          else if (cust) { let pts = custPoints(cust); if (pts) { if (b.flipH) pts = pts.map(([x, y]) => [1 - x, y]); if (b.flipV) pts = pts.map(([x, y]) => [x, 1 - y]); out.push({ ...base, type: 'poly', pts }); } else out.push({ ...base, type: 'rect' }); }
          else if (prst === 'line') out.push({ id: S.lid(), type: 'line', name, x: b.flipH ? b.x + b.w : b.x, y: b.flipV ? b.y + b.h : b.y, w: b.flipH ? -b.w : b.w, h: b.flipV ? -b.h : b.h, stroke: stroke || '#111111', sw: base.sw || 2 });
          else {
            const adj = desc(kid(spPr, A, 'prstGeom'), A, 'gd');
            const adjVal = adj ? parseInt(String(adj.getAttribute('fmla')).replace(/\D/g, ''), 10) : 16667;
            const radius = prst === 'roundRect' ? ((Number.isFinite(adjVal) ? adjVal : 16667) / 100000) * Math.min(box.w, box.h) : 0;
            out.push({ ...base, type: 'rect', radius });
          }
        }
        const t = textLayer(el, box, ctx.theme, ctx);
        if (t) out.push(t);
      } else if (el.localName === 'pic') {
        const b = xfrmOf(kid(el, P, 'spPr'), ctx), blip = kid(el, P, 'blipFill');
        if (!b || !blip) continue;
        const img = await image(blip, ctx);
        const prst = kid(kid(el, P, 'spPr'), A, 'prstGeom')?.getAttribute('prst');
        if (img) out.push({ id: S.lid(), type: 'image', name, x: b.x, y: b.y, w: b.w, h: b.h, rot: b.rot || undefined, ...img, shape: prst === 'ellipse' ? 'ellipse' : undefined });
      } else if (el.localName === 'cxnSp') {
        const spPr = kid(el, P, 'spPr'), b = xfrmOf(spPr, ctx), ln = spPr && kid(spPr, A, 'ln');
        if (!b) continue;
        out.push({ id: S.lid(), type: 'line', name, x: b.flipH ? b.x + b.w : b.x, y: b.flipV ? b.y + b.h : b.y, w: b.flipH ? -b.w : b.w, h: b.flipV ? -b.h : b.h,
          stroke: color(kid(ln, A, 'solidFill'), ctx.theme)?.hex || '#111111', sw: Math.max(1, (num(ln, 'w', 12700) / EMU) * ctx.k) });
      }
    }
  }
  async function image(blipFill, ctx) {
    const blip = kid(blipFill, A, 'blip');
    const rid = blip && (blip.getAttributeNS(R, 'embed') || blip.getAttribute('r:embed'));
    const target = rid && ctx.rels[rid];
    if (!target || !ctx.zip[target]) return null;
    const ext = target.split('.').pop().toLowerCase(), type = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml' }[ext];
    if (!type) return null;
    const bytes = await ctx.zip[target]();
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    const src = `data:${type};base64,${btoa(bin)}`;
    const dims = await new Promise((ok) => { const im = new Image(); im.onload = () => ok([im.naturalWidth, im.naturalHeight]); im.onerror = () => ok([0, 0]); im.src = src; });
    return { src, iw: dims[0] || 100, ih: dims[1] || 100 };
  }

  async function importPptx(buf, opts = {}) {
    const zip = await unzip(buf);
    const pres = xml(await text(zip, 'ppt/presentation.xml'));
    const sz = desc(pres, P, 'sldSz');
    const slideW = num(sz, 'cx', 9144000) / EMU, slideH = num(sz, 'cy', 6858000) / EMU;
    const presRels = xml(await text(zip, 'ppt/_rels/presentation.xml.rels'));
    const firstId = desc(pres, P, 'sldId');
    const rid = firstId && (firstId.getAttributeNS(R, 'id') || firstId.getAttribute('r:id'));
    const relEl = [...presRels.getElementsByTagName('Relationship')].find((r) => r.getAttribute('Id') === rid);
    const slidePath = relPath('ppt/presentation.xml', relEl ? relEl.getAttribute('Target') : 'slides/slide1.xml');
    const slide = xml(await text(zip, slidePath));
    const relsName = slidePath.replace(/([^/]+)$/, '_rels/$1.rels');
    const rels = {};
    const relsDoc = zip[relsName] ? xml(await text(zip, relsName)) : null;
    if (relsDoc) for (const r of relsDoc.getElementsByTagName('Relationship')) rels[r.getAttribute('Id')] = relPath(slidePath, r.getAttribute('Target'));
    const themeName = Object.keys(zip).find((n) => /^ppt\/theme\/theme\d+\.xml$/.test(n));
    const theme = themeColors(themeName ? xml(await text(zip, themeName)) : null);
    // Map into the target size (keeps the original design's pixel dimensions)
    const W = opts.width || slideW, k = W / slideW, H = slideH * k;
    const ctx = { zip, rels, theme, k, map: (b) => ({ ...b, x: (b.x / EMU) * k, y: (b.y / EMU) * k, w: (b.w / EMU) * k, h: (b.h / EMU) * k }) };
    const layers = [];
    const spTree = desc(slide, P, 'spTree');
    await walk(spTree, ctx, layers);
    let bg = '#ffffff';
    const bgPr = desc(slide, P, 'bgPr');
    if (bgPr) { const f = fill(bgPr, theme); if (f.fill !== undefined) bg = f.fill; if (kid(bgPr, A, 'blipFill')) { const img = await image(kid(bgPr, A, 'blipFill'), ctx); if (img) layers.unshift({ id: S.lid(), type: 'image', name: 'Background photo', x: 0, y: 0, w: W, h: H, ...img }); } }
    else if (opts.transparent) bg = null;
    const pages = (pres.getElementsByTagNameNS(P, 'sldId') || []).length || 1;
    return { w: Math.round(W), h: Math.round(H), bg, name: opts.name || 'Edited in Canva', layers, pages };
  }
  S.importPptx = importPptx;
  S.unzip = unzip;
})(typeof window !== 'undefined' ? window : globalThis);
