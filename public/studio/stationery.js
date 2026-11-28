/* Signaldesk Studio — stationery mockups (business card, letterhead, envelope).
 * Each piece is drawn flat at print proportions from the exact logo revision,
 * then warped onto a perspective quad on a textured desk with light and shadow.
 */
(function (root) {
  'use strict';
  const S = root.Studio;
  const W = 1600, H = 1100;

  let noiseTile = null;
  function noise() {
    if (noiseTile) return noiseTile;
    noiseTile = document.createElement('canvas'); noiseTile.width = noiseTile.height = 192;
    const x = noiseTile.getContext('2d'), img = x.createImageData(192, 192);
    for (let i = 0; i < img.data.length; i += 4) { const v = 118 + Math.random() * 22; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    x.putImageData(img, 0, 0);
    return noiseTile;
  }
  // Map an image onto quad [tl, tr, br, bl] by subdividing into affine triangles (perspective approximation)
  function warp(ctx, img, q, n = 14) {
    const P = (u, v) => {
      const top = [q[0][0] + (q[1][0] - q[0][0]) * u, q[0][1] + (q[1][1] - q[0][1]) * u], bot = [q[3][0] + (q[2][0] - q[3][0]) * u, q[3][1] + (q[2][1] - q[3][1]) * u];
      // ease v slightly toward the far edge to mimic foreshortening
      const vv = v + (q[1][1] < q[2][1] ? 0 : 0) * v * (1 - v);
      return [top[0] + (bot[0] - top[0]) * vv, top[1] + (bot[1] - top[1]) * vv];
    };
    const iw = img.width, ih = img.height;
    const tri = (s0, s1, s2, d0, d1, d2) => {
      ctx.save(); ctx.beginPath();
      // expand the clip a hair to hide seams
      const cx = (d0[0] + d1[0] + d2[0]) / 3, cy = (d0[1] + d1[1] + d2[1]) / 3, g = (p) => [p[0] + (p[0] - cx) * 0.02, p[1] + (p[1] - cy) * 0.02];
      const e0 = g(d0), e1 = g(d1), e2 = g(d2);
      ctx.moveTo(e0[0], e0[1]); ctx.lineTo(e1[0], e1[1]); ctx.lineTo(e2[0], e2[1]); ctx.closePath(); ctx.clip();
      const den = s0[0] * (s1[1] - s2[1]) + s1[0] * (s2[1] - s0[1]) + s2[0] * (s0[1] - s1[1]);
      if (!den) { ctx.restore(); return; }
      const a = (d0[0] * (s1[1] - s2[1]) + d1[0] * (s2[1] - s0[1]) + d2[0] * (s0[1] - s1[1])) / den;
      const b = (d0[1] * (s1[1] - s2[1]) + d1[1] * (s2[1] - s0[1]) + d2[1] * (s0[1] - s1[1])) / den;
      const c = (d0[0] * (s2[0] - s1[0]) + d1[0] * (s0[0] - s2[0]) + d2[0] * (s1[0] - s0[0])) / den;
      const d = (d0[1] * (s2[0] - s1[0]) + d1[1] * (s0[0] - s2[0]) + d2[1] * (s1[0] - s0[0])) / den;
      const e = (d0[0] * (s1[0] * s2[1] - s2[0] * s1[1]) + d1[0] * (s2[0] * s0[1] - s0[0] * s2[1]) + d2[0] * (s0[0] * s1[1] - s1[0] * s0[1])) / den;
      const f = (d0[1] * (s1[0] * s2[1] - s2[0] * s1[1]) + d1[1] * (s2[0] * s0[1] - s0[0] * s2[1]) + d2[1] * (s0[0] * s1[1] - s1[0] * s0[1])) / den;
      ctx.transform(a, b, c, d, e, f); ctx.drawImage(img, 0, 0); ctx.restore();
    };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const u0 = i / n, u1 = (i + 1) / n, v0 = j / n, v1 = (j + 1) / n;
      const s = [[u0 * iw, v0 * ih], [u1 * iw, v0 * ih], [u1 * iw, v1 * ih], [u0 * iw, v1 * ih]], d = [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];
      tri(s[0], s[1], s[2], d[0], d[1], d[2]); tri(s[0], s[2], s[3], d[0], d[2], d[3]);
    }
  }
  const path = (ctx, q) => { ctx.beginPath(); ctx.moveTo(...q[0]); q.slice(1).forEach((p) => ctx.lineTo(...p)); ctx.closePath(); };
  function placeSurface(ctx, flat, q, light = 0.12) {
    ctx.save(); ctx.filter = 'blur(22px)'; ctx.fillStyle = 'rgba(30,24,16,.28)'; path(ctx, q.map(([x, y]) => [x + 16, y + 26])); ctx.fill(); ctx.restore();
    warp(ctx, flat, q);
    ctx.save(); path(ctx, q); ctx.clip();
    // paper grain and a soft directional light across the surface
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.22; ctx.fillStyle = ctx.createPattern(noise(), 'repeat'); ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    const g = ctx.createLinearGradient(q[0][0], q[0][1], q[2][0], q[2][1]); g.addColorStop(0, `rgba(255,255,255,${light})`); g.addColorStop(1, `rgba(0,0,0,${light})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.2; path(ctx, q); ctx.stroke(); ctx.restore();
  }
  function desk(ctx, tone) {
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, S.mix(tone, '#ffffff', 0.35)); g.addColorStop(1, S.mix(tone, '#000000', 0.12));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.35; ctx.fillStyle = ctx.createPattern(noise(), 'repeat'); ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    const v = ctx.createRadialGradient(W * 0.45, H * 0.4, 200, W * 0.5, H * 0.5, 1000); v.addColorStop(0, 'rgba(255,255,255,.12)'); v.addColorStop(1, 'rgba(0,0,0,.22)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }
  function flat(w, h, bg) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, w, h); return [c, x]; }
  async function logoImg(doc, maxW, maxH) {
    const k = Math.min(maxW / doc.w, maxH / doc.h);
    return S.toCanvas({ ...doc, bg: null }, k * 2);
  }
  const drawFit = (x, img, cx, cy, maxW, maxH) => { const k = Math.min(maxW / img.width, maxH / img.height), w = img.width * k, h = img.height * k; x.drawImage(img, cx - w / 2, cy - h / 2, w, h); return { w, h }; };
  const textLines = (x, lines, x0, y0, lh, font, color) => { x.font = font; x.fillStyle = color; lines.forEach((t, i) => x.fillText(t, x0, y0 + i * lh)); };
  const bars = (x, x0, y0, w, n, gap, color) => { x.fillStyle = color; for (let i = 0; i < n; i++) x.fillRect(x0, y0 + i * gap, w * (i % 5 === 4 ? 0.55 : 0.92 + (i % 3) * 0.03), gap * 0.22); };

  // opts: { logo: horizontal doc, icon: compact doc, pal, name, info: {person, role, email, phone, web, address} }
  async function businessCard(o) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d');
    desk(ctx, '#cfc6b8');
    const [front, fx] = flat(1050, 600, o.pal.background);
    drawFit(fx, await logoImg(o.logo, 760, 300), 525, 300, 760, 300);
    const [back, bx] = flat(1050, 600, '#ffffff');
    const ic = await logoImg(o.icon, 220, 220); drawFit(bx, ic, 170, 300, 200, 200);
    bx.fillStyle = o.pal.symbol; bx.fillRect(330, 120, 4, 360);
    textLines(bx, [o.info.person, o.info.role], 380, 230, 54, '700 44px Inter, sans-serif', o.pal.ink);
    textLines(bx, [o.info.email, o.info.phone, o.info.web], 380, 350, 44, '400 30px Inter, sans-serif', S.mix(o.pal.ink, '#ffffff', 0.25));
    placeSurface(ctx, back, [[700, 210], [1340, 150], [1420, 520], [770, 600]], 0.1);
    placeSurface(ctx, front, [[230, 420], [880, 360], [960, 760], [290, 840]], 0.14);
    return c;
  }
  async function letterhead(o) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d');
    desk(ctx, '#b9c2c0');
    const [sheet, x] = flat(1240, 1754, '#fdfcf9');
    drawFit(x, await logoImg(o.logo, 520, 170), 100 + 260, 150, 520, 170);
    textLines(x, [o.info.address, `${o.info.phone} · ${o.info.email}`], 760, 120, 36, '400 24px Inter, sans-serif', S.mix(o.pal.ink, '#ffffff', 0.3));
    x.fillStyle = o.pal.symbol; x.fillRect(100, 270, 1040, 4);
    textLines(x, ['Dear Client,'], 100, 380, 40, '600 28px Inter, sans-serif', o.pal.ink);
    bars(x, 100, 430, 1040, 22, 46, '#cfcac0');
    textLines(x, [o.info.person, o.info.role], 100, 1520, 40, '600 26px Inter, sans-serif', o.pal.ink);
    x.fillStyle = o.pal.accent; x.fillRect(100, 1660, 220, 10);
    textLines(x, [o.info.web], 900, 1680, 30, '600 24px Inter, sans-serif', o.pal.symbol);
    placeSurface(ctx, sheet, [[470, 70], [1160, 120], [1110, 1050], [380, 1000]], 0.1);
    return c;
  }
  async function envelope(o) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d');
    desk(ctx, '#c9b9a6');
    const [env, x] = flat(2200, 1100, '#f6f1e7');
    x.strokeStyle = 'rgba(0,0,0,.08)'; x.lineWidth = 6; x.beginPath(); x.moveTo(0, 0); x.lineTo(1100, 560); x.lineTo(2200, 0); x.stroke();
    drawFit(x, await logoImg(o.logo, 640, 220), 140 + 320, 190, 640, 220);
    textLines(x, [o.info.address], 140, 360, 40, '400 30px Inter, sans-serif', S.mix(o.pal.ink, '#ffffff', 0.3));
    textLines(x, ['Ms. Jordan Avery', '1200 Market Street, Suite 4', 'Springfield, ST 10001'], 1150, 720, 64, '500 44px Inter, sans-serif', '#2b2b2b');
    x.fillStyle = o.pal.symbol; x.fillRect(1900, 90, 170, 200); x.fillStyle = '#ffffff'; x.fillRect(1915, 105, 140, 170);
    drawFit(x, await logoImg(o.icon, 110, 110), 1985, 190, 100, 100);
    placeSurface(ctx, env, [[180, 260], [1380, 190], [1440, 820], [230, 900]], 0.12);
    return c;
  }
  S.stationery = { businessCard, letterhead, envelope, warp };
})(typeof window !== 'undefined' ? window : globalThis);
