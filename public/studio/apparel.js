/* Signaldesk Studio — illustrated quotes, retro gym and streetwear apparel.
 * Original vector illustrations built from editable shapes (mountains, pines,
 * sun, waves, dumbbells…), multi-niche quote banks and blank typography layouts.
 */
(function (root) {
  'use strict';
  const S = root.Studio;
  const { L, lin, mix, fit, readableOn } = S;

  // ---------- quote banks (broad niches) ----------
  const QUOTES = {
    outdoors: ['Adventure awaits', 'The mountains are calling', 'Take a hike', 'Stay wild', 'Find your trail', 'Into the wild we go'],
    motivation: ['Stay humble, hustle hard', 'Progress over perfection', 'Do it scared', 'Dream big, work hard', 'One day or day one', 'Be the energy you want'],
    fitness: ['Sweat now, shine later', 'Strong is the new pretty', 'No pain no gain', 'Train insane', 'Lift heavy, live light', 'Earn your body'],
    coffee: ['But first, coffee', 'Powered by coffee', 'Espresso yourself', 'Coffee & kindness', 'Life happens, coffee helps'],
    teacher: ['Teach, love, inspire', 'Teaching is my superpower', 'Little minds, big ideas'],
    nurse: ['Nurse life', 'Caring is my calling', 'Heroes wear scrubs'],
    family: ['Home is where the heart is', 'Family over everything', 'Made with love'],
    pets: ['Dog mom', 'Life is better with a cat', 'Who rescued who'],
    travel: ['Wander often', 'Not all who wander are lost', 'Passport ready'],
    kindness: ['Be kind', 'Choose joy', 'Good things take time', 'Stay positive'],
  };
  const NICHES = Object.keys(QUOTES);
  const nicheFor = (text) => {
    const t = String(text || '').toLowerCase();
    return [['fitness', /gym|fit|lift|train|muscle|iron/], ['outdoors', /hike|mountain|camp|trail|outdoor|wild|forest/], ['coffee', /coffee|cafe|espresso|latte/],
      ['teacher', /teach|school|class/], ['nurse', /nurse|medic|scrubs/], ['pets', /dog|cat|pet|paw/], ['travel', /travel|wander|trip/], ['family', /family|mom|dad|home/]]
      .find(([, re]) => re.test(t))?.[0] || null;
  };
  function sampleQuote(c, k = 0) {
    const niche = c.niche && QUOTES[c.niche] ? c.niche : nicheFor(`${c.brand} ${c.audience} ${c.prompt || ''}`) || NICHES[S.hash(c.brand || '') % NICHES.length];
    const list = QUOTES[niche];
    return { niche, quote: list[(S.hash(`${c.brand}|${c.copySeed || 0}`) + k) % list.length] };
  }

  // ---------- vector illustration parts (all separate, editable layers) ----------
  const ill = {
    sun(cx, cy, r, color, o = {}) {
      const out = [L.circle(cx, cy, r, color, { name: 'Sun' })];
      if (o.rays) for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        out.push(L.line(cx + Math.cos(a) * r * 1.2, cy + Math.sin(a) * r * 1.2, cx + Math.cos(a) * r * 1.55, cy + Math.sin(a) * r * 1.55, color, r * 0.09, { name: 'Sun ray' }));
      }
      return out;
    },
    // semicircle sun split into horizontal bands
    bandedSun(cx, cy, r, colors) {
      const out = [], bands = 6;
      for (let i = 0; i < bands; i++) {
        const y1 = cy - r + (i * r) / bands + (i ? 4 + i * 3 : 0), y2 = cy - r + ((i + 1) * r) / bands;
        if (y2 <= y1) continue;
        const pts = [], n = 8, half = (y) => Math.sqrt(Math.max(r * r - (cy - y) ** 2, 0));
        for (let j = 0; j <= n; j++) { const y = y1 + (j / n) * (y2 - y1); pts.push([(cx - half(y) - (cx - r)) / (2 * r), (y - y1) / (y2 - y1)]); }
        for (let j = n; j >= 0; j--) { const y = y1 + (j / n) * (y2 - y1); pts.push([(cx + half(y) - (cx - r)) / (2 * r), (y - y1) / (y2 - y1)]); }
        out.push(L.poly(cx - r, y1, 2 * r, y2 - y1, pts.map(([a, b]) => [S.round(a, 4), S.round(b, 4)]), colors[Math.min(colors.length - 1, Math.floor((i / bands) * colors.length))], { name: `Sun band ${i + 1}` }));
      }
      return out;
    },
    mountains(x, y, w, h, colors, seed = 1) {
      const r = S.rng('mtn' + seed), out = [];
      colors.forEach((col, layer) => {
        const peaks = 3 + r.int(3), pts = [[0, 1]];
        for (let i = 0; i <= peaks * 2; i++) pts.push([i / (peaks * 2), i % 2 ? r.range(0.05 + layer * 0.15, 0.35 + layer * 0.2) : r.range(0.45 + layer * 0.1, 0.75)]);
        pts.push([1, 1]);
        const yy = y + h * layer * 0.18;
        out.push(L.poly(x, yy, w, h - h * layer * 0.18, pts.map(([a, b]) => [S.round(a, 4), S.round(b, 4)]), col, { name: `Mountains ${layer + 1}` }));
        if (layer === 0) { // snow caps on the back range
          pts.forEach(([px, py], i) => { if (i > 0 && i < pts.length - 1 && py < 0.3) out.push(L.poly(x + px * w - w * 0.03, yy + py * h, w * 0.06, h * 0.08, [[0.5, 0], [1, 0.8], [0.7, 0.6], [0.5, 1], [0.3, 0.6], [0, 0.8]], '#ffffff', { name: 'Snow cap', opacity: 0.85 })); });
        }
      });
      return out;
    },
    pine(x, y, w, h, color) {
      return [
        L.rect(x + w * 0.45, y + h * 0.82, w * 0.1, h * 0.18, color, { name: 'Pine trunk' }),
        L.poly(x, y + h * 0.42, w, h * 0.45, [[0.5, 0], [1, 1], [0, 1]], color, { name: 'Pine' }),
        L.poly(x + w * 0.1, y + h * 0.2, w * 0.8, h * 0.4, [[0.5, 0], [1, 1], [0, 1]], color, { name: 'Pine' }),
        L.poly(x + w * 0.22, y, w * 0.56, h * 0.3, [[0.5, 0], [1, 1], [0, 1]], color, { name: 'Pine' }),
      ];
    },
    forest(x, y, w, h, color, seed = 1) {
      const r = S.rng('forest' + seed), out = [];
      let px = x;
      while (px < x + w - w * 0.05) { const tw = w * r.range(0.06, 0.1), th = h * r.range(0.55, 1); out.push(...ill.pine(px, y + h - th, tw, th, color)); px += tw * r.range(0.55, 0.9); }
      return out;
    },
    waves(x, y, w, h, color, n = 3) {
      const out = [];
      for (let k = 0; k < n; k++) {
        const pts = [];
        for (let i = 0; i <= 16; i++) pts.push([i / 16, 0.5 + Math.sin((i / 16) * Math.PI * 4 + k) * 0.5]);
        for (let i = 16; i >= 0; i--) pts.push([i / 16, Math.min(1, 0.5 + Math.sin((i / 16) * Math.PI * 4 + k) * 0.5 + 0.55)]);
        out.push(L.poly(x, y + k * h * 0.35, w, h * 0.3, pts.map(([a, b]) => [S.round(a, 4), S.round(Math.min(1, Math.max(0, b)), 4)]), color, { name: `Wave ${k + 1}`, opacity: 1 - k * 0.15 }));
      }
      return out;
    },
    birds(x, y, s, color, n = 3) {
      return Array.from({ length: n }, (_, i) => L.poly(x + i * s * 1.4, y + (i % 2) * s * 0.4, s, s * 0.4, [[0, 0], [0.5, 0.7], [1, 0], [0.5, 1]], color, { name: 'Bird' }));
    },
    tent(x, y, w, h, color, door) {
      return [L.poly(x, y, w, h, [[0.5, 0], [1, 1], [0, 1]], color, { name: 'Tent' }), L.poly(x + w * 0.38, y + h * 0.45, w * 0.24, h * 0.55, [[0.5, 0], [1, 1], [0, 1]], door, { name: 'Tent door' })];
    },
    dumbbell(x, y, w, h, color, accent) {
      return [
        L.rect(x + w * 0.2, y + h * 0.42, w * 0.6, h * 0.16, color, { radius: h * 0.06, name: 'Bar' }),
        L.rect(x, y + h * 0.12, w * 0.12, h * 0.76, color, { radius: h * 0.06, name: 'Plate' }), L.rect(x + w * 0.12, y + h * 0.22, w * 0.08, h * 0.56, accent, { radius: h * 0.04, name: 'Plate' }),
        L.rect(x + w * 0.88, y + h * 0.12, w * 0.12, h * 0.76, color, { radius: h * 0.06, name: 'Plate' }), L.rect(x + w * 0.8, y + h * 0.22, w * 0.08, h * 0.56, accent, { radius: h * 0.04, name: 'Plate' }),
      ];
    },
    laurel(cx, cy, r, color) {
      const out = [];
      for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
        const a = Math.PI / 2 + side * (0.35 + i * 0.32), lx = cx + Math.cos(a) * r, ly = cy + Math.sin(a) * r * 0.9;
        out.push(L.ellipse(lx - r * 0.09, ly - r * 0.04, r * 0.18, r * 0.08, color, { rot: (a * 180) / Math.PI + 90 * side, name: 'Laurel leaf' }));
      }
      return out;
    },
    stars(cx, cy, r, color, n = 3) {
      const star = []; for (let i = 0; i < 10; i++) { const rr = i % 2 ? 0.2 : 0.5, a = (i * Math.PI) / 5 - Math.PI / 2; star.push([S.round(0.5 + rr * Math.cos(a), 4), S.round(0.5 + rr * Math.sin(a), 4)]); }
      return Array.from({ length: n }, (_, i) => L.poly(cx + (i - (n - 1) / 2) * r * 2.6 - r, cy - r, r * 2, r * 2, star, color, { name: 'Star' }));
    },
  };

  // ---------- illustrated quote layouts ----------
  const QUOTE_VARIANTS = ['Vintage outdoor badge', 'Mountain sunset', 'Bold typography stack', 'Streetwear block', 'Script & florals', 'Blank typography layout'];
  function quoteArt(ctx, ink, W, H) {
    const { c, v, f } = ctx, q = String(c.headline || sampleQuote(c).quote), out = [];
    const T = (text, x, y, w, h, o = {}) => {
      const l = fit(L.text(text, x, y, w, h, { font: f.h, weight: f.hw, align: 'center', lh: 1.02, color: ink.main, ...o }), 12);
      const used = S.wrap(l).length * l.size * (l.lh || 1.15);
      if (used < h) l.y += (h - used) / 2; // centre vertically in its slot
      return l;
    };
    const sub = c.description && c.description.length < 60 ? c.description : (c.audience || '').toUpperCase();
    const cx = W / 2;
    switch (v % 6) {
      case 0: { // Vintage outdoor badge: circle frame with mountains, pines, sun and banner
        const R = W * 0.36, cy = H * 0.4;
        out.push(L.circle(cx, cy, R, ink.cut === 'transparent' ? ink.soft : ink.soft, { name: 'Badge background' }));
        out.push(...ill.sun(cx + R * 0.32, cy - R * 0.25, R * 0.2, ink.accent, { rays: false }));
        out.push(...ill.birds(cx - R * 0.55, cy - R * 0.45, R * 0.12, ink.main, 3));
        out.push(...ill.mountains(cx - R * 0.84, cy - R * 0.35, R * 1.68, R * 0.95, [mix(ink.main, ink.soft, 0.45), ink.main], S.hash(c.brand)));
        out.push(...ill.forest(cx - R * 0.74, cy + R * 0.18, R * 1.48, R * 0.48, ink.main, 2));
        out.push(L.ellipse(cx - R, cy - R, R * 2, R * 2, null, { stroke: ink.main, sw: W * 0.018, name: 'Badge ring' }), L.ellipse(cx - R * 1.08, cy - R * 1.08, R * 2.16, R * 2.16, null, { stroke: ink.accent, sw: W * 0.006, name: 'Outer ring' }));
        out.push(L.rect(cx - R * 1.2, cy + R * 0.62, R * 2.4, H * 0.1, ink.accent, { radius: 8, name: 'Banner' }));
        out.push(T(q.toUpperCase(), cx - R * 1.12, cy + R * 0.66, R * 2.24, H * 0.085, { size: W * 0.07, color: ink.onAccent, ls: 2, name: 'Quote' }));
        out.push(T(sub || 'EST. ' + new Date().getFullYear(), W * 0.15, cy + R * 1.08, W * 0.7, H * 0.05, { font: f.b, weight: 700, size: W * 0.03, ls: 6, color: ink.main, name: 'Subline' }));
        break;
      }
      case 1: { // Mountain sunset landscape with script + caps
        out.push(...ill.bandedSun(cx, H * 0.42, W * 0.32, [ink.accent, mix(ink.accent, ink.main, 0.4), ink.main]));
        out.push(...ill.mountains(W * 0.1, H * 0.25, W * 0.8, H * 0.2, [mix(ink.main, ink.soft, 0.35), ink.main], S.hash(c.brand) + 3));
        out.push(...ill.waves(W * 0.16, H * 0.46, W * 0.68, H * 0.06, ink.main, 2));
        const words = q.split(' '), first = words.slice(0, Math.ceil(words.length / 2)).join(' '), rest = words.slice(Math.ceil(words.length / 2)).join(' ');
        out.push(T(first, W * 0.06, H * 0.56, W * 0.88, H * 0.16, { font: S.SCRIPT_FONT, weight: 400, size: W * 0.13, rot: -5, lh: 1.25, name: 'Quote script' }));
        out.push(T(rest.toUpperCase() || ' ', W * 0.08, H * 0.72, W * 0.84, H * 0.11, { size: W * 0.11, ls: 4, name: 'Quote caps' }));
        out.push(T(sub || '', W * 0.2, H * 0.85, W * 0.6, H * 0.04, { font: f.b, weight: 700, size: W * 0.028, ls: 8, color: ink.accent, name: 'Subline' }));
        break;
      }
      case 2: { // Bold typography stack
        const words = q.toUpperCase().split(/\s+/), lines = [];
        for (let i = 0; i < words.length; i++) { const last = lines[lines.length - 1]; if (last && (last + ' ' + words[i]).length <= 9) lines[lines.length - 1] = last + ' ' + words[i]; else lines.push(words[i]); }
        const lh = (H * 0.7) / Math.max(lines.length, 1);
        lines.forEach((t, i) => {
          if (i % 2 === 1) out.push(L.rect(W * 0.06, H * 0.12 + i * lh + lh * 0.08, W * 0.88, lh * 0.84, ink.accent, { name: 'Highlight' }));
          out.push(T(t, W * 0.06, H * 0.12 + i * lh, W * 0.88, lh, { font: 'Archivo Black', weight: 400, size: lh * 0.9, color: i % 2 ? ink.onAccent : ink.main, outline: i === lines.length - 1 && lines.length > 2 ? W * 0.006 : undefined, name: `Line ${i + 1}` }));
        });
        out.push(T(sub || '★ ★ ★', W * 0.15, H * 0.86, W * 0.7, H * 0.05, { font: f.b, weight: 700, size: W * 0.03, ls: 10, name: 'Subline' }));
        break;
      }
      case 3: { // Contemporary streetwear block
        out.push(T(q.toUpperCase(), W * 0.04, H * 0.06, W * 0.92, H * 0.5, { font: 'Bebas Neue', weight: 400, size: W * 0.3, outline: W * 0.006, lh: 0.9, name: 'Quote outline' }));
        out.push(L.rect(W * 0.08, H * 0.5, W * 0.84, H * 0.16, ink.main, { rot: -6, name: 'Block' }));
        out.push(T(q.toUpperCase(), W * 0.1, H * 0.53, W * 0.8, H * 0.1, { font: 'Bebas Neue', weight: 400, size: W * 0.1, color: ink.cutText, rot: -6, ls: 3, name: 'Block text' }));
        out.push(L.text(`${(c.brand || 'STUDIO').toUpperCase()}\nCOLLECTION ${new Date().getFullYear()}\n© ALL RIGHTS RESERVED`, W * 0.08, H * 0.74, W * 0.5, H * 0.14, { font: f.b, weight: 800, size: W * 0.026, lh: 1.35, color: ink.main, name: 'Label' }));
        out.push(L.rect(W * 0.66, H * 0.74, W * 0.26, H * 0.12, null, { stroke: ink.main, sw: 4, name: 'Tag box' }), L.text('SD/01', W * 0.66, H * 0.775, W * 0.26, H * 0.05, { font: 'Space Grotesk', weight: 700, size: W * 0.04, color: ink.accent, align: 'center', name: 'Tag' }));
        break;
      }
      case 4: { // Script & florals
        out.push(...ill.laurel(cx, H * 0.46, W * 0.36, ink.accent));
        out.push(T(q, W * 0.14, H * 0.3, W * 0.72, H * 0.3, { font: S.SCRIPT_FONT, weight: 400, size: W * 0.11, lh: 1.3, name: 'Quote script' }));
        out.push(...ill.stars(cx, H * 0.68, W * 0.025, ink.accent, 3));
        out.push(T((sub || c.brand || '').toUpperCase(), W * 0.2, H * 0.74, W * 0.6, H * 0.05, { font: f.b, weight: 700, size: W * 0.03, ls: 8, name: 'Subline' }));
        break;
      }
      default: // Blank typography layout: frame + guides + editable placeholder text
        out.push(T('YOUR QUOTE HERE', W * 0.12, H * 0.32, W * 0.76, H * 0.16, { size: W * 0.1, name: 'Quote (edit me)' }));
        out.push(L.rect(cx - W * 0.1, H * 0.5, W * 0.2, 6, ink.accent, { name: 'Accent rule' }));
        out.push(T('Supporting line — edit or delete', W * 0.15, H * 0.54, W * 0.7, H * 0.05, { font: f.b, weight: 500, size: W * 0.035, color: ink.accent, name: 'Subline (edit me)' }));
        out.push(T('BRAND / YEAR', W * 0.2, H * 0.78, W * 0.6, H * 0.04, { font: f.b, weight: 700, size: W * 0.025, ls: 8, name: 'Footer (edit me)' }));
    }
    return out;
  }
  function quotes(ctx) {
    const { pal } = ctx;
    const light = { main: pal.d, accent: pal.p, soft: pal.s, onAccent: readableOn(pal.p), cut: 'transparent', cutText: '#ffffff' };
    const dark = { main: pal.l, accent: pal.a, soft: mix(pal.d, '#ffffff', 0.18), onAccent: readableOn(pal.a), cut: 'transparent', cutText: pal.d };
    const W = 1500, H = 1800;
    const print = quoteArt(ctx, light, W, H), printDark = quoteArt(ctx, dark, W, H);
    const fromBox = { x: 0, y: 0, w: W, h: H };
    return [
      { key: 'quote-print', label: 'Print file (light shirts)', doc: { w: W, h: H, bg: null, name: 'Quote print — light', layers: print } },
      { key: 'quote-print-dark', label: 'Print file (dark shirts)', doc: { w: W, h: H, bg: null, name: 'Quote print — dark', layers: printDark } },
      { key: 'quote-poster', label: 'Wall art poster (4:5)', doc: { w: 1200, h: 1500, bg: lin(160, pal.l, mix(pal.s, pal.l, 0.5)), name: 'Quote poster', layers: S.place(print, fromBox, { x: 60, y: 40, w: 1080, h: 1296 }) } },
      { key: 'quote-post', label: 'Instagram post (1:1)', doc: { w: 1080, h: 1080, bg: pal.d, name: 'Quote post', layers: S.place(printDark, fromBox, { x: 140, y: 40, w: 800, h: 960 }) } },
    ];
  }

  // ---------- retro gym (added as T-shirt variants) ----------
  function retroGym(ctx, ink) {
    const { c, f } = ctx, W = 1500, H = 1800, name = String(c.brand || 'Iron Club').toUpperCase(), out = [];
    out.push(...ill.laurel(W / 2, H * 0.44, W * 0.34, ink.accent));
    out.push(...ill.dumbbell(W * 0.22, H * 0.3, W * 0.56, H * 0.12, ink.main, ink.accent));
    out.push(fit(L.text(name, W * 0.06, H * 0.45, W * 0.88, H * 0.18, { font: 'Oswald', weight: 700, size: W * 0.16, color: ink.main, align: 'center', ls: 6, lh: 1, name: 'Gym name' }), 12));
    out.push(L.rect(W * 0.18, H * 0.64, W * 0.64, H * 0.08, ink.accent, { name: 'Banner' }));
    out.push(fit(L.text(String(c.headline || 'Lift heavy, live light').toUpperCase(), W * 0.2, H * 0.655, W * 0.6, H * 0.05, { font: f.b, weight: 800, size: W * 0.04, color: ink.onAccent, align: 'center', ls: 4, name: 'Motto' }), 10));
    out.push(...ill.stars(W / 2, H * 0.79, W * 0.022, ink.main, 5));
    out.push(L.text(`EST. ${new Date().getFullYear()} · ATHLETIC DEPT.`, W * 0.1, H * 0.83, W * 0.8, H * 0.04, { font: f.b, weight: 700, size: W * 0.03, color: ink.main, align: 'center', ls: 8, name: 'Est' }));
    return out;
  }

  S.illus = ill;
  S.QUOTES = QUOTES;
  S.sampleQuote = sampleQuote;
  S.templates.quote = { variants: QUOTE_VARIANTS, build: quotes };
  S.retroGym = retroGym;
})(typeof window !== 'undefined' ? window : globalThis);
