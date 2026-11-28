/* Signaldesk Studio — image tools.
 * Background removal for photos with plain or simple backgrounds: flood-fills from
 * the image edges, removing pixels close to the sampled background colours, then
 * feathers the cut-out edge. Runs in the browser; nothing is uploaded.
 */
(function (root) {
  'use strict';
  const S = root.Studio;
  async function removeBackground(src, tolerance = 40, feather = 2) {
    const im = await new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });
    const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h);
    const img = x.getImageData(0, 0, w, h), d = img.data;
    // background colours = clusters sampled along the border
    const samples = [];
    for (let i = 0; i < w; i += Math.max(1, Math.floor(w / 40))) samples.push(i * 4, ((h - 1) * w + i) * 4);
    for (let j = 0; j < h; j += Math.max(1, Math.floor(h / 40))) samples.push(j * w * 4, (j * w + w - 1) * 4);
    const bgs = [];
    for (const o of samples) { const col = [d[o], d[o + 1], d[o + 2]]; if (!bgs.some((b) => Math.hypot(b[0] - col[0], b[1] - col[1], b[2] - col[2]) < 18)) bgs.push(col); if (bgs.length > 12) break; }
    const near = (o) => bgs.some((b) => Math.hypot(b[0] - d[o], b[1] - d[o + 1], b[2] - d[o + 2]) <= tolerance);
    const seen = new Uint8Array(w * h), stack = [];
    for (let i = 0; i < w; i++) stack.push(i, (h - 1) * w + i);
    for (let j = 0; j < h; j++) stack.push(j * w, j * w + w - 1);
    while (stack.length) {
      const p = stack.pop();
      if (seen[p]) continue;
      seen[p] = 1;
      if (!near(p * 4)) continue;
      d[p * 4 + 3] = 0;
      const px = p % w, py = (p / w) | 0;
      if (px > 0) stack.push(p - 1); if (px < w - 1) stack.push(p + 1); if (py > 0) stack.push(p - w); if (py < h - 1) stack.push(p + w);
    }
    if (feather > 0) { // soften the cut edge
      const a = new Uint8ClampedArray(w * h); for (let p = 0; p < w * h; p++) a[p] = d[p * 4 + 3];
      for (let p = 0; p < w * h; p++) if (a[p] === 255) { const px = p % w, py = (p / w) | 0; let n = 0, t = 0;
        for (let dy = -feather; dy <= feather; dy++) for (let dx = -feather; dx <= feather; dx++) { const qx = px + dx, qy = py + dy; if (qx >= 0 && qy >= 0 && qx < w && qy < h) { t += a[qy * w + qx]; n++; } }
        d[p * 4 + 3] = Math.min(255, Math.round((t / n) * 1.15)); }
    }
    x.putImageData(img, 0, 0);
    let removed = 0; for (let p = 0; p < w * h; p++) if (d[p * 4 + 3] === 0) removed++;
    return { src: c.toDataURL('image/png'), iw: w, ih: h, removed: removed / (w * h) };
  }
  S.removeBackground = removeBackground;
})(typeof window !== 'undefined' ? window : globalThis);
