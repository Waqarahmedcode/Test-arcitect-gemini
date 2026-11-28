/* Signaldesk Studio — SVG path support.
 * Parses SVG path data (M L H V C S Q T A Z, absolute and relative) into absolute
 * move/line/cubic segments so the same vector can be drawn in SVG, on canvas and
 * written to PPTX custom geometry. A path layer stores its source `d` in its own
 * coordinate box `vb` [w, h] and is scaled into the layer's x/y/w/h.
 */
(function (root) {
  'use strict';
  const S = root.Studio;
  const NUM = /-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi;

  function tokenize(d) {
    const out = [];
    const re = /([MmLlHhVvCcSsQqTtAaZz])|(-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/g;
    let m;
    while ((m = re.exec(d))) out.push(m[1] || +m[2]);
    return out;
  }
  // Arc → cubic beziers (SVG implementation notes F.6)
  function arcToCubics(x1, y1, rx, ry, phi, fa, fs, x2, y2) {
    if (!rx || !ry) return [[x1, y1, x2, y2, x2, y2]];
    const sin = Math.sin((phi * Math.PI) / 180), cos = Math.cos((phi * Math.PI) / 180);
    const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, x1p = cos * dx + sin * dy, y1p = -sin * dx + cos * dy;
    rx = Math.abs(rx); ry = Math.abs(ry);
    const lam = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
    if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
    const sign = fa === fs ? -1 : 1, num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p, den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
    const co = sign * Math.sqrt(Math.max(0, num / den));
    const cxp = (co * rx * y1p) / ry, cyp = (-co * ry * x1p) / rx;
    const cx = cos * cxp - sin * cyp + (x1 + x2) / 2, cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
    const ang = (ux, uy, vx, vy) => { const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy); return a; };
    let t1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry), dt = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
    if (!fs && dt > 0) dt -= 2 * Math.PI; else if (fs && dt < 0) dt += 2 * Math.PI;
    const n = Math.ceil(Math.abs(dt) / (Math.PI / 2)), seg = dt / n, k = (4 / 3) * Math.tan(seg / 4), out = [];
    const pt = (t) => [cx + rx * Math.cos(t) * cos - ry * Math.sin(t) * sin, cy + rx * Math.cos(t) * sin + ry * Math.sin(t) * cos];
    const dv = (t) => [-rx * Math.sin(t) * cos - ry * Math.cos(t) * sin, -rx * Math.sin(t) * sin + ry * Math.cos(t) * cos];
    for (let i = 0; i < n; i++) {
      const a = t1 + i * seg, b = a + seg, p0 = pt(a), p3 = pt(b), d0 = dv(a), d3 = dv(b);
      out.push([p0[0] + k * d0[0], p0[1] + k * d0[1], p3[0] - k * d3[0], p3[1] - k * d3[1], p3[0], p3[1]]);
    }
    return out;
  }
  // → [{c:'M',p:[x,y]}, {c:'L',p:[x,y]}, {c:'C',p:[x1,y1,x2,y2,x,y]}, {c:'Z'}]
  function parse(d) {
    const t = tokenize(String(d || '')), out = [];
    let i = 0, cmd = null, x = 0, y = 0, sx = 0, sy = 0, lc = null, lq = null;
    const next = () => t[i++];
    while (i < t.length) {
      if (typeof t[i] === 'string') cmd = next();
      else if (!cmd) { i++; continue; }
      const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
      if (C === 'Z') { out.push({ c: 'Z' }); x = sx; y = sy; lc = lq = null; if (typeof t[i] !== 'string') cmd = null; continue; }
      if (C === 'M') { x = (rel ? x : 0) + next(); y = (rel ? y : 0) + next(); sx = x; sy = y; out.push({ c: 'M', p: [x, y] }); cmd = rel ? 'l' : 'L'; lc = lq = null; continue; }
      if (C === 'L') { x = (rel ? x : 0) + next(); y = (rel ? y : 0) + next(); out.push({ c: 'L', p: [x, y] }); lc = lq = null; continue; }
      if (C === 'H') { x = (rel ? x : 0) + next(); out.push({ c: 'L', p: [x, y] }); lc = lq = null; continue; }
      if (C === 'V') { y = (rel ? y : 0) + next(); out.push({ c: 'L', p: [x, y] }); lc = lq = null; continue; }
      if (C === 'C' || C === 'S') {
        let x1, y1;
        if (C === 'C') { x1 = (rel ? x : 0) + next(); y1 = (rel ? y : 0) + next(); }
        else { x1 = lc ? 2 * x - lc[0] : x; y1 = lc ? 2 * y - lc[1] : y; }
        const x2 = (rel ? x : 0) + next(), y2 = (rel ? y : 0) + next(), ex = (rel ? x : 0) + next(), ey = (rel ? y : 0) + next();
        out.push({ c: 'C', p: [x1, y1, x2, y2, ex, ey] }); lc = [x2, y2]; lq = null; x = ex; y = ey; continue;
      }
      if (C === 'Q' || C === 'T') {
        let qx, qy;
        if (C === 'Q') { qx = (rel ? x : 0) + next(); qy = (rel ? y : 0) + next(); }
        else { qx = lq ? 2 * x - lq[0] : x; qy = lq ? 2 * y - lq[1] : y; }
        const ex = (rel ? x : 0) + next(), ey = (rel ? y : 0) + next();
        out.push({ c: 'C', p: [x + (2 / 3) * (qx - x), y + (2 / 3) * (qy - y), ex + (2 / 3) * (qx - ex), ey + (2 / 3) * (qy - ey), ex, ey] });
        lq = [qx, qy]; lc = null; x = ex; y = ey; continue;
      }
      if (C === 'A') {
        const rx = next(), ry = next(), rot = next(), fa = next(), fs = next(), ex = (rel ? x : 0) + next(), ey = (rel ? y : 0) + next();
        for (const c of arcToCubics(x, y, rx, ry, rot, +fa, +fs, ex, ey)) out.push({ c: 'C', p: c });
        x = ex; y = ey; lc = lq = null; continue;
      }
      i++;
    }
    return out;
  }
  function bounds(segs) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const s of segs) if (s.p) for (let i = 0; i < s.p.length; i += 2) { x0 = Math.min(x0, s.p[i]); x1 = Math.max(x1, s.p[i]); y0 = Math.min(y0, s.p[i + 1]); y1 = Math.max(y1, s.p[i + 1]); }
    return isFinite(x0) ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : { x: 0, y: 0, w: 0, h: 0 };
  }
  const r = (v) => Math.round(v * 100) / 100;
  // absolute path string mapped into the layer box
  function mapped(l) {
    const segs = l._segs && l._d === l.d ? l._segs : parse(l.d);
    const [vw, vh] = l.vb || [1, 1], kx = l.w / (vw || 1), ky = l.h / (vh || 1);
    return segs.map((s) => (s.c === 'Z' ? 'Z' : s.c + s.p.map((v, i) => r(i % 2 ? l.y + v * ky : l.x + v * kx)).join(' '))).join('');
  }
  function canvasPath(ctx, l) {
    const [vw, vh] = l.vb || [1, 1], kx = l.w / (vw || 1), ky = l.h / (vh || 1), X = (v) => l.x + v * kx, Y = (v) => l.y + v * ky;
    for (const s of parse(l.d)) {
      if (s.c === 'M') ctx.moveTo(X(s.p[0]), Y(s.p[1]));
      else if (s.c === 'L') ctx.lineTo(X(s.p[0]), Y(s.p[1]));
      else if (s.c === 'C') ctx.bezierCurveTo(X(s.p[0]), Y(s.p[1]), X(s.p[2]), Y(s.p[3]), X(s.p[4]), Y(s.p[5]));
      else ctx.closePath();
    }
  }
  // DrawingML custom geometry in EMU-space path units
  function custGeom(l, W, H) {
    const [vw, vh] = l.vb || [1, 1], kx = W / (vw || 1), ky = H / (vh || 1), pt = (x, y) => `<a:pt x="${Math.round(x * kx)}" y="${Math.round(y * ky)}"/>`;
    const body = parse(l.d).map((s) => s.c === 'M' ? `<a:moveTo>${pt(s.p[0], s.p[1])}</a:moveTo>` : s.c === 'L' ? `<a:lnTo>${pt(s.p[0], s.p[1])}</a:lnTo>` : s.c === 'C' ? `<a:cubicBezTo>${pt(s.p[0], s.p[1])}${pt(s.p[2], s.p[3])}${pt(s.p[4], s.p[5])}</a:cubicBezTo>` : '<a:close/>').join('');
    const fill = l.fill ? '' : ' fill="none"';
    return `<a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="0" t="0" r="r" b="b"/><a:pathLst><a:path w="${Math.max(1, Math.round(W))}" h="${Math.max(1, Math.round(H))}"${fill}>${body}</a:path></a:pathLst></a:custGeom>`;
  }
  // Fit a raw path into a layer: computes its own bounds so the layer box hugs the shape
  function pathLayer(d, box, o = {}) {
    const b = o.vb ? { x: 0, y: 0, w: o.vb[0], h: o.vb[1] } : bounds(parse(d));
    const k = Math.min(box.w / (b.w || 1), box.h / (b.h || 1));
    const segs = parse(d).map((s) => (s.p ? { c: s.c, p: s.p.map((v, i) => (i % 2 ? v - b.y : v - b.x)) } : s));
    const d2 = segs.map((s) => (s.c === 'Z' ? 'Z' : s.c + s.p.map(r).join(' '))).join('');
    const w = b.w * k, h = b.h * k;
    return { id: S.lid(), type: 'path', name: o.name || 'Vector shape', d: d2, vb: [b.w || 1, b.h || 1], x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h, fill: o.fill === undefined ? '#111111' : o.fill, ...o, vb: [b.w || 1, b.h || 1] };
  }
  S.paths = { parse, bounds, mapped, canvasPath, custGeom, arcToCubics };
  S.pathLayer = pathLayer;
})(typeof window !== 'undefined' ? window : globalThis);
