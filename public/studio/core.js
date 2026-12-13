/* Signaldesk Studio — layered design model, palettes, fonts, icons and renderers.
 *
 * A design ("doc") is plain JSON so it can be saved, edited in the app, rendered
 * to SVG/PNG, and exported to PPTX where every layer stays a separate, editable
 * Canva element:
 *
 *   { w, h, bg, name, layers: [ layer, ... ] }
 *   bg     : '#hex' | {type:'linear', angle, stops:[[0,'#hex'],[1,'#hex']]} | null (transparent)
 *   layer  : { id, type, name, x, y, w, h, rot?, opacity?, shadow? , ...type props }
 *     rect    fill, radius?, stroke?, sw?
 *     ellipse fill, stroke?, sw?
 *     poly    pts:[[0..1,0..1],...] (relative to the box), fill, stroke?, sw?
 *     line    (x,y) → (x+w, y+h), stroke, sw
 *     text    text, font, size, weight, color, align, lh?, ls?, italic?, outline? (stroke width; hollow text)
 *     image   src (data URL), iw, ih (natural size), radius? | shape:'ellipse', credit?
 *   fill   : '#hex' | gradient (as bg) | null
 */
(function (root) {
  'use strict';

  // ---------- small utilities ----------
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const round = (v, p = 2) => Math.round(v * 10 ** p) / 10 ** p;
  const escXml = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
  function hash(str) {
    let h = 2166136261;
    for (const ch of String(str)) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
    return h >>> 0;
  }
  function rng(seed) {
    let a = hash(seed) || 1;
    const next = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    next.int = (n) => Math.floor(next() * n);
    next.pick = (arr) => arr[Math.floor(next() * arr.length)];
    next.range = (a2, b2) => a2 + next() * (b2 - a2);
    return next;
  }
  let uidN = 0;
  const lid = (p = 'l') => `${p}${Date.now().toString(36)}${(uidN++).toString(36)}`;

  // ---------- colour ----------
  const isHex = (c) => /^#[0-9a-f]{6}$/i.test(c || '');
  function hexToRgb(h) {
    const n = parseInt(String(h).slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const rgbToHex = (r, g, b) => '#' + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  function mix(a, b, t) {
    const x = hexToRgb(a), y = hexToRgb(b);
    return rgbToHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
  }
  function luminance(h) {
    const [r, g, b] = hexToRgb(h).map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  const contrast = (a, b) => {
    const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  };
  const readableOn = (bg, dark = '#111111', light = '#ffffff') => (contrast(bg, dark) >= contrast(bg, light) ? dark : light);
  const lin = (angle, ...stops) => ({ type: 'linear', angle, stops: stops.map((c, i) => [i / (stops.length - 1), c]) });

  // ---------- palettes (p primary, s soft, a accent, d dark, l light) ----------
  const PALETTES = [
    { name: 'Mint studio', p: '#167d68', s: '#d8f4e7', a: '#f2b544', d: '#10231f', l: '#f7f5f2' },
    { name: 'Indigo editorial', p: '#5546c6', s: '#dcd8ff', a: '#ff8a5c', d: '#1b1640', l: '#f5f3ff' },
    { name: 'Coral sunset', p: '#e0603f', s: '#ffdbc6', a: '#2b4c7e', d: '#2a1712', l: '#fff7ee' },
    { name: 'Obsidian gold', p: '#c9a227', s: '#3a3f47', a: '#e8e2d0', d: '#111317', l: '#f4f1ea' },
    { name: 'Ocean', p: '#147ca0', s: '#bdeaf5', a: '#ffb347', d: '#0b2a36', l: '#edf9fb' },
    { name: 'Olive', p: '#596846', s: '#e1e6ce', a: '#c2703d', d: '#22261b', l: '#f9f6eb' },
    { name: 'Blush', p: '#d6567a', s: '#ffd9e3', a: '#6b4eff', d: '#2d1420', l: '#fff5f7' },
    { name: 'Electric', p: '#3a5bff', s: '#c9f24b', a: '#ff4d8d', d: '#0d0f1a', l: '#f2f4ff' },
    { name: 'Terracotta', p: '#b5532f', s: '#f1c9a5', a: '#2f5d50', d: '#2b1a12', l: '#fbf3ea' },
    { name: 'Forest', p: '#1f5f3f', s: '#a8d5a2', a: '#f4c542', d: '#0f2419', l: '#f3f7f0' },
    { name: 'Lavender', p: '#7b5cd6', s: '#e5dcff', a: '#2ec4b6', d: '#1e1533', l: '#faf8ff' },
    { name: 'Monochrome', p: '#111111', s: '#d9d9d9', a: '#ff3b30', d: '#000000', l: '#ffffff' },
  ];
  function palette(c) {
    const base = PALETTES[clamp(Math.trunc(+c.scheme || 0), 0, PALETTES.length - 1)];
    const p = isHex(c.accent) ? c.accent : base.p;
    return { ...base, p, s: isHex(c.accent) ? mix(c.accent, '#ffffff', 0.78) : base.s };
  }

  // ---------- fonts (all available in Canva and on Google Fonts) ----------
  const FONT_PAIRS = [
    { name: 'Editorial serif', h: 'Playfair Display', hw: 700, b: 'Inter', bw: 400 },
    { name: 'Friendly sans', h: 'Poppins', hw: 800, b: 'Poppins', bw: 400 },
    { name: 'Condensed display', h: 'Bebas Neue', hw: 400, b: 'Montserrat', bw: 500, upper: true, track: 2 },
    { name: 'Tech grotesk', h: 'Space Grotesk', hw: 700, b: 'DM Sans', bw: 400 },
    { name: 'Classic serif', h: 'DM Serif Display', hw: 400, b: 'Lora', bw: 400 },
    { name: 'Heavy impact', h: 'Archivo Black', hw: 400, b: 'Archivo', bw: 400, upper: true },
    { name: 'Luxury', h: 'Cormorant Garamond', hw: 700, b: 'Montserrat', bw: 400, track: 1 },
    { name: 'Retro display', h: 'Abril Fatface', hw: 400, b: 'Josefin Sans', bw: 400 },
    { name: 'Sport condensed', h: 'Oswald', hw: 700, b: 'Roboto', bw: 400, upper: true, track: 1 },
    { name: 'Clean geometric', h: 'Montserrat', hw: 800, b: 'Montserrat', bw: 400 },
  ];
  const STYLE_FONTS = { Editorial: [0, 4, 6], Minimal: [3, 9, 1], Bold: [2, 5, 8], 'Soft studio': [1, 7, 3] };
  const SCRIPT_FONT = 'Pacifico';
  const FONT_FAMILIES = [...new Set(FONT_PAIRS.flatMap((f) => [f.h, f.b]).concat(SCRIPT_FONT, 'Space Mono'))];
  const GOOGLE_FONTS_URL =
    'https://fonts.googleapis.com/css2?' +
    [
      'Abril+Fatface', 'Archivo:wght@400;700', 'Archivo+Black', 'Bebas+Neue', 'Cormorant+Garamond:wght@500;700',
      'DM+Sans:wght@400;700', 'DM+Serif+Display', 'Inter:wght@400;600;800', 'Josefin+Sans:wght@400;700',
      'Lora:wght@400;700', 'Montserrat:wght@400;500;600;800', 'Oswald:wght@400;700', 'Pacifico',
      'Playfair+Display:wght@400;700;900', 'Poppins:wght@400;600;800', 'Roboto:wght@400;700', 'Space+Grotesk:wght@400;700', 'Space+Mono:wght@400;700',
    ].map((f) => 'family=' + f).join('&') + '&display=swap';
  function fonts(c, r) {
    const list = STYLE_FONTS[c.style] || STYLE_FONTS.Editorial;
    const fp = parseInt(c.fontPair, 10), idx = fp >= 0 ? fp : list[(r ? r.int(list.length) : 0)];
    return FONT_PAIRS[clamp(idx, 0, FONT_PAIRS.length - 1)];
  }

  // ---------- icons, drawn from editable primitives on a 100×100 grid ----------
  // c circle(cx,cy,r)  r rect(x,y,w,h,radius)  e ellipse(x,y,w,h)  eo ellipse outline(x,y,w,h,sw)
  // p polygon([x,y,...])  l line(x1,y1,x2,y2,width)   role: 0 main, 1 accent, 2 cut-out (background)
  function starPts(cx, cy, ro, ri, n, rot = -90) {
    const out = [];
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 ? ri : ro, a = ((rot + (i * 180) / n) * Math.PI) / 180;
      out.push(round(cx + r * Math.cos(a)), round(cy + r * Math.sin(a)));
    }
    return out;
  }
  const rays = (n, r1, r2, w, role) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i * 2 * Math.PI) / n;
      return ['l', round(50 + r1 * Math.cos(a)), round(50 + r1 * Math.sin(a)), round(50 + r2 * Math.cos(a)), round(50 + r2 * Math.sin(a)), w, role];
    });
  const ICONS = {
    home: [['p', [50, 12, 90, 46, 80, 46, 80, 88, 20, 88, 20, 46, 10, 46], 0], ['r', 42, 60, 16, 28, 3, 2], ['r', 26, 54, 12, 12, 2, 1]],
    star: [['p', starPts(50, 52, 44, 19, 5), 0], ['p', starPts(50, 52, 18, 8, 5), 1]],
    heart: [['c', 32, 38, 21, 0], ['c', 68, 38, 21, 0], ['p', [13, 46, 87, 46, 50, 88], 0], ['c', 30, 34, 6, 2]],
    bolt: [['p', [58, 6, 20, 56, 46, 56, 38, 94, 80, 40, 54, 40, 64, 6], 0]],
    leaf: [['p', [52, 8, 80, 26, 88, 54, 74, 80, 50, 92, 28, 82, 14, 58, 22, 30], 0], ['l', 50, 26, 50, 90, 5, 2], ['l', 50, 50, 66, 38, 4, 2], ['l', 50, 66, 34, 54, 4, 2]],
    camera: [['r', 34, 20, 32, 16, 5, 0], ['r', 10, 30, 80, 54, 12, 0], ['c', 50, 57, 18, 2], ['c', 50, 57, 10, 1], ['c', 76, 41, 4, 2]],
    chat: [['r', 10, 14, 80, 58, 16, 0], ['p', [26, 66, 22, 90, 50, 70], 0], ['c', 32, 43, 6, 2], ['c', 50, 43, 6, 2], ['c', 68, 43, 6, 2]],
    mail: [['r', 8, 22, 84, 58, 9, 0], ['p', [10, 28, 50, 58, 90, 28, 90, 36, 50, 66, 10, 36], 2]],
    phone: [['r', 28, 6, 44, 88, 11, 0], ['r', 34, 16, 32, 60, 3, 2], ['c', 50, 84, 4, 2], ['r', 42, 10, 16, 3, 1.5, 1]],
    pin: [['c', 50, 38, 30, 0], ['p', [24, 52, 76, 52, 50, 94], 0], ['c', 50, 38, 12, 2]],
    calendar: [['r', 28, 8, 9, 18, 4, 0], ['r', 63, 8, 9, 18, 4, 0], ['r', 12, 18, 76, 72, 10, 0], ['r', 12, 18, 76, 20, 10, 1], ['r', 12, 30, 76, 8, 0, 1],
      ...[0, 1, 2].flatMap((cI) => [0, 1].map((rI) => ['r', 24 + cI * 20, 48 + rI * 20, 12, 12, 3, 2]))],
    clock: [['c', 50, 50, 42, 0], ['c', 50, 50, 33, 2], ['l', 50, 50, 50, 26, 7, 0], ['l', 50, 50, 68, 60, 7, 1], ['c', 50, 50, 6, 0]],
    cart: [['l', 6, 18, 22, 18, 7, 0], ['l', 22, 18, 32, 64, 7, 0], ['p', [24, 28, 92, 28, 82, 64, 32, 64], 0], ['c', 38, 80, 8, 1], ['c', 74, 80, 8, 1]],
    bag: [['c', 50, 34, 18, 0], ['c', 50, 34, 11, 2], ['r', 16, 34, 68, 56, 9, 0], ['c', 38, 50, 4, 2], ['c', 62, 50, 4, 2]],
    gift: [['c', 39, 22, 10, 1], ['c', 61, 22, 10, 1], ['r', 14, 40, 72, 48, 5, 0], ['r', 10, 28, 80, 16, 5, 1], ['r', 45, 28, 10, 60, 0, 2]],
    cup: [['l', 36, 6, 36, 20, 5, 1], ['l', 52, 4, 52, 20, 5, 1], ['c', 72, 54, 15, 0], ['c', 72, 54, 8, 2], ['r', 16, 28, 54, 56, 14, 0], ['r', 10, 84, 66, 8, 4, 1]],
    book: [['p', [8, 18, 47, 24, 47, 88, 8, 82], 0], ['p', [53, 24, 92, 18, 92, 82, 53, 88], 1], ['l', 16, 36, 38, 39, 4, 2], ['l', 16, 50, 38, 53, 4, 2]],
    music: [['c', 30, 74, 14, 0], ['c', 72, 66, 14, 0], ['r', 38, 18, 8, 58, 0, 0], ['r', 80, 10, 8, 58, 0, 0], ['p', [38, 18, 88, 8, 88, 24, 38, 34], 1]],
    play: [['c', 50, 50, 44, 0], ['p', [40, 28, 74, 50, 40, 72], 2]],
    cloud: [['c', 34, 58, 20, 0], ['c', 58, 44, 26, 0], ['c', 76, 62, 15, 0], ['r', 16, 56, 70, 22, 11, 0], ['c', 52, 44, 8, 1]],
    sun: [['c', 50, 50, 22, 0], ...rays(8, 31, 44, 7, 1)],
    moon: [['c', 48, 52, 38, 0], ['c', 68, 36, 30, 2], ['p', starPts(78, 72, 9, 4, 4), 1]],
    rocket: [['p', [34, 54, 18, 78, 34, 72], 1], ['p', [66, 54, 82, 78, 66, 72], 1], ['p', [40, 72, 60, 72, 50, 96], 1], ['p', [50, 6, 68, 30, 68, 72, 32, 72, 32, 30], 0], ['c', 50, 40, 9, 2]],
    chart: [['r', 12, 54, 18, 32, 4, 0], ['r', 41, 36, 18, 50, 4, 1], ['r', 70, 18, 18, 68, 4, 0], ['l', 6, 92, 94, 92, 5, 0]],
    target: [['c', 50, 50, 44, 0], ['c', 50, 50, 33, 2], ['c', 50, 50, 22, 0], ['c', 50, 50, 11, 1]],
    shield: [['p', [50, 6, 86, 20, 82, 60, 50, 94, 18, 60, 14, 20], 0], ['p', [32, 50, 44, 62, 68, 36, 75, 43, 44, 74, 25, 57], 2]],
    bell: [['c', 50, 12, 7, 0], ['p', [50, 14, 74, 30, 78, 66, 88, 76, 12, 76, 22, 66, 26, 30], 0], ['c', 50, 84, 9, 1]],
    lock: [['c', 50, 40, 22, 0], ['c', 50, 40, 13, 2], ['r', 20, 42, 60, 48, 9, 0], ['c', 50, 62, 6, 2], ['r', 47, 62, 6, 13, 2, 2]],
    user: [['c', 50, 32, 19, 0], ['e', 16, 58, 68, 40, 0], ['c', 50, 32, 9, 1]],
    globe: [['c', 50, 50, 42, 0], ['eo', 32, 8, 36, 84, 4, 2], ['l', 50, 8, 50, 92, 4, 2], ['l', 8, 50, 92, 50, 4, 2], ['l', 14, 30, 86, 30, 4, 2], ['l', 14, 70, 86, 70, 4, 2]],
    diamond: [['p', [28, 14, 72, 14, 92, 38, 50, 90, 8, 38], 0], ['p', [8, 38, 92, 38, 50, 90], 1], ['p', [36, 38, 64, 38, 50, 14], 2]],
    crown: [['p', [10, 30, 32, 54, 50, 20, 68, 54, 90, 30, 82, 76, 18, 76], 0], ['r', 18, 80, 64, 10, 4, 1], ['c', 10, 28, 7, 1], ['c', 50, 18, 7, 1], ['c', 90, 28, 7, 1]],
    flame: [['p', [50, 4, 72, 34, 82, 60, 72, 86, 50, 96, 28, 86, 18, 60, 28, 40, 40, 52, 42, 28], 0], ['p', [50, 50, 62, 66, 60, 84, 50, 90, 40, 84, 38, 68], 1]],
    drop: [['p', [50, 6, 76, 46, 24, 46], 0], ['c', 50, 62, 30, 0], ['c', 40, 62, 8, 2]],
    mountain: [['p', [4, 88, 36, 28, 54, 56, 66, 42, 96, 88], 0], ['p', [36, 28, 47, 46, 40, 42, 34, 50, 26, 44], 1], ['c', 80, 22, 9, 1]],
    briefcase: [['r', 34, 14, 32, 20, 6, 0], ['r', 40, 20, 20, 10, 2, 2], ['r', 8, 30, 84, 56, 9, 0], ['r', 8, 52, 84, 6, 0, 2], ['r', 44, 48, 12, 14, 3, 1]],
    bulb: [['c', 50, 40, 30, 0], ['r', 37, 62, 26, 16, 4, 0], ['r', 40, 80, 20, 9, 4, 1], ['l', 44, 46, 50, 56, 4, 2], ['l', 56, 46, 50, 56, 4, 2]],
    palette: [['c', 50, 50, 42, 0], ['c', 32, 38, 7, 1], ['c', 52, 26, 7, 2], ['c', 70, 36, 7, 1], ['c', 28, 60, 7, 2], ['c', 62, 66, 12, 2]],
    sparkle: [['p', starPts(44, 54, 40, 10, 4), 0], ['p', starPts(78, 20, 16, 5, 4), 1]],
    tag: [['p', [8, 48, 46, 10, 92, 10, 92, 54, 54, 92], 0], ['c', 72, 30, 8, 2]],
    wave: [['p', [4, 60, 18, 48, 32, 60, 46, 48, 60, 60, 74, 48, 88, 60, 96, 54, 96, 92, 4, 92], 0], ['p', [4, 40, 18, 28, 32, 40, 46, 28, 60, 40, 74, 28, 88, 40, 96, 34, 96, 46, 88, 52, 74, 40, 60, 52, 46, 40, 32, 52, 18, 40, 4, 52], 1]],
  };
  const ICON_NAMES = Object.keys(ICONS);
  const KEYWORDS = [
    [/coffee|caf[eé]|brew|espresso|tea\b|bakery/i, 'cup'], [/home|house|real ?estate|property|interior/i, 'home'],
    [/fit|gym|energy|power|electric|volt/i, 'bolt'], [/green|eco|nature|organic|field|garden|plant|botanic|herb/i, 'leaf'],
    [/photo|camera|film|studio|lens/i, 'camera'], [/chat|talk|social|community|forum|podcast/i, 'chat'],
    [/mail|letter|news|post/i, 'mail'], [/travel|map|local|place|tour|city/i, 'pin'], [/time|watch|hour/i, 'clock'],
    [/shop|store|market|cart|retail/i, 'cart'], [/fashion|boutique|bag|apparel|wear/i, 'bag'], [/gift|present|party/i, 'gift'],
    [/book|learn|academy|school|edu|course|read/i, 'book'], [/music|sound|beat|audio|song/i, 'music'],
    [/video|media|play|stream|tv|youtube/i, 'play'], [/cloud|tech|data|digital|software|app|ai\b|saas/i, 'cloud'],
    [/sun|summer|solar|bright/i, 'sun'], [/night|dream|sleep|moon|calm/i, 'moon'], [/launch|startup|rocket|growth|space/i, 'rocket'],
    [/financ|analytic|chart|invest|account|money/i, 'chart'], [/target|goal|focus|aim/i, 'target'],
    [/secure|safe|law|guard|insur|protect/i, 'shield'], [/people|team|agency|hr|talent|coach/i, 'user'],
    [/world|global|international|earth/i, 'globe'], [/luxury|jewel|premium|diamond|gem/i, 'diamond'],
    [/king|queen|royal|crown|elite/i, 'crown'], [/fire|hot|spice|bbq|grill|burn/i, 'flame'], [/water|drop|clean|spa|pure/i, 'drop'],
    [/mountain|outdoor|adventure|peak|hike|trail/i, 'mountain'], [/business|consult|work|office|career/i, 'briefcase'],
    [/idea|creative|design|innov/i, 'bulb'], [/art|paint|colou?r|craft/i, 'palette'], [/magic|beauty|glow|sparkle|skin/i, 'sparkle'],
    [/sale|price|deal|discount/i, 'tag'], [/love|care|wedding|heart|kind/i, 'heart'], [/star|stellar|shine/i, 'star'],
    [/sea|ocean|surf|wave|beach/i, 'wave'], [/event|plan|schedule|calendar/i, 'calendar'], [/alert|notify|bell/i, 'bell'],
  ];
  function iconFor(text, fallbackSeed = '') {
    for (const [re, name] of KEYWORDS) if (re.test(text || '')) return name;
    return ICON_NAMES[hash(fallbackSeed || text) % ICON_NAMES.length];
  }
  // Turn an icon into editable layers inside box {x,y,size}; colors {main, accent, cut}
  function iconLayers(name, x, y, size, colors, label = name) {
    const def = ICONS[name] || ICONS.star, k = size / 100, out = [];
    const col = (role) => (role === 1 ? colors.accent : role === 2 ? colors.cut : colors.main);
    def.forEach((d, i) => {
      const [t] = d, n = `${label} ${i + 1}`;
      if (t === 'c') out.push({ id: lid(), type: 'ellipse', name: n, x: x + (d[1] - d[3]) * k, y: y + (d[2] - d[3]) * k, w: d[3] * 2 * k, h: d[3] * 2 * k, fill: col(d[4]) });
      else if (t === 'e') out.push({ id: lid(), type: 'ellipse', name: n, x: x + d[1] * k, y: y + d[2] * k, w: d[3] * k, h: d[4] * k, fill: col(d[5]) });
      else if (t === 'eo') out.push({ id: lid(), type: 'ellipse', name: n, x: x + d[1] * k, y: y + d[2] * k, w: d[3] * k, h: d[4] * k, fill: null, stroke: col(d[6]), sw: d[5] * k });
      else if (t === 'r') out.push({ id: lid(), type: 'rect', name: n, x: x + d[1] * k, y: y + d[2] * k, w: d[3] * k, h: d[4] * k, radius: (d[5] || 0) * k, fill: col(d[6]) });
      else if (t === 'l') out.push({ id: lid(), type: 'line', name: n, x: x + d[1] * k, y: y + d[2] * k, w: (d[3] - d[1]) * k, h: (d[4] - d[2]) * k, stroke: col(d[6]), sw: d[5] * k });
      else if (t === 'p') {
        const xs = d[1].filter((_, j) => j % 2 === 0), ys = d[1].filter((_, j) => j % 2 === 1);
        const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
        const bw = Math.max(maxX - minX, 0.01), bh = Math.max(maxY - minY, 0.01);
        out.push({ id: lid(), type: 'poly', name: n, x: x + minX * k, y: y + minY * k, w: bw * k, h: bh * k,
          pts: xs.map((px, j) => [round((px - minX) / bw, 4), round((ys[j] - minY) / bh, 4)]), fill: col(d[2]) });
      }
    });
    return out;
  }

  // 3D version: an extruded depth copy underneath and gradient-lit faces on top
  function iconLayers3d(name, x, y, size, colors, label = name) {
    const d = Math.max(1, size * 0.05), cut = colors.cut;
    const depth = iconLayers(name, x, y + d, size, { main: colors.depth || mix(colors.main, '#000000', 0.35), accent: mix(colors.accent, '#000000', 0.35), cut: '__cut' }, label + ' depth')
      .filter((l) => l.fill !== '__cut' && l.stroke !== '__cut');
    const face = iconLayers(name, x, y, size, { main: '__m', accent: '__a', cut }, label).map((l) => {
      const lit = (c, k) => lin(150, mix(c, '#ffffff', k), c);
      if (l.fill === '__m') l.fill = lit(colors.main, colors.main.toLowerCase() === '#ffffff' ? 0 : 0.42);
      if (l.fill === '__a') l.fill = lit(colors.accent, 0.4);
      if (l.stroke === '__m') l.stroke = colors.main;
      if (l.stroke === '__a') l.stroke = colors.accent;
      if (colors.main.toLowerCase() === '#ffffff' && l.fill && l.fill.stops) l.fill = lin(160, '#ffffff', mix('#ffffff', colors.tint || '#dddddd', 0.35));
      return l;
    });
    return [...depth, ...face];
  }

  // ---------- text measuring & wrapping ----------
  const fallbackFamily=(l)=>l.fontFallback==='serif'?'Georgia, serif':l.fontFallback==='monospace'?'monospace':'sans-serif';
  let measureCtx = null;
  function measure(text, l) {
    if (typeof document !== 'undefined') {
      measureCtx = measureCtx || document.createElement('canvas').getContext('2d');
      measureCtx.font = `${l.italic ? 'italic ' : ''}${l.weight || 400} ${l.size}px "${l.font}"${l.fontFallback?", "+fallbackFamily(l):""}`;
      return measureCtx.measureText(text).width + (l.ls || 0) * Math.max(text.length - 1, 0);
    }
    return text.length * l.size * 0.55 + (l.ls || 0) * text.length;
  }
  function wrap(l) {
    const lines = [];
    for (const para of String(l.text ?? '').split('\n')) {
      const words = para.split(/\s+/).filter(Boolean);
      if (!words.length) { lines.push(''); continue; }
      let line = '';
      for (const w of words) {
        const test = line ? line + ' ' + w : w;
        if (line && measure(test, l) > l.w + 0.5) { lines.push(line); line = w; } else line = test;
      }
      lines.push(line);
    }
    return lines;
  }
  // Shrink a text layer's font size until it fits its box (used by generators)
  function fit(l, minSize = 10) {
    const lh = l.lh || 1.15;
    for (let i = 0; i < 60; i++) {
      const lines = wrap(l), widest = Math.max(...lines.map((t) => measure(t, l)));
      if (lines.length * l.size * lh <= l.h + 1 && widest <= l.w + 1) break;
      if (l.size <= minSize) break;
      l.size = Math.max(minSize, Math.floor(l.size * 0.94));
    }
    return l;
  }

  // ---------- SVG renderer ----------
  function gradDef(id, g, box) {
    const a = ((g.angle || 0) * Math.PI) / 180, dx = Math.cos(a) / 2, dy = Math.sin(a) / 2;
    return `<linearGradient id="${id}" x1="${round(0.5 - dx, 4)}" y1="${round(0.5 - dy, 4)}" x2="${round(0.5 + dx, 4)}" y2="${round(0.5 + dy, 4)}">${g.stops
      .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  }
  let svgCount = 0;
  // Cut-outs: a layer with `cut: [key|id, ...]` punches its own shape (plus `cutGap` px)
  // out of those target layers, leaving real transparency. `cutOnly` cutters are not drawn.
  const layerRef = (l) => l.key || l.id;
  function cutMap(doc) {
    const map = new Map();
    for (const c of doc.layers) if (!c.hidden && Array.isArray(c.cut)) for (const t of c.cut) { if (!map.has(t)) map.set(t, []); map.get(t).push(c); }
    return map;
  }
  function svg(doc, opts = {}) {
    const defs = [], body = [], uid = `sd${(svgCount++).toString(36)}`;
    let gi = 0;
    const paint = (f, box) => {
      if (!f) return 'none';
      if (typeof f === 'string') return f;
      const id = `${uid}g${gi++}`;
      defs.push(gradDef(id, f, box));
      return `url(#${id})`;
    };
    // ov: {color, gap} renders the layer in a single colour (used inside masks)
    const el = (l, extra = '', ov = null) => {
      const cx = l.x + l.w / 2, cy = l.y + l.h / 2;
      const common = [
        l.rot ? `transform="rotate(${round(l.rot)} ${round(cx)} ${round(cy)})"` : '',
        !ov && l.opacity != null && l.opacity < 1 ? `opacity="${l.opacity}"` : '',
        !ov && opts.ids ? `data-id="${l.id}"` : '',
      ];
      if (l.shadow && !ov) {
        const id = `${uid}s${gi++}`;
        defs.push(`<filter id="${id}" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="${l.shadow.y || 0}" stdDeviation="${(l.shadow.blur || 0) / 2}" flood-color="${l.shadow.color || '#000'}" flood-opacity="${l.shadow.alpha ?? 0.25}"/></filter>`);
        common.push(`filter="url(#${id})"`);
      }
      const attrs = common.filter(Boolean).join(' ') + extra;
      const fillOf = (f) => (ov ? (f ? ov.color : 'none') : paint(f));
      const gap = ov && ov.gap ? ov.gap : 0;
      const strokeCol = ov ? ov.color : l.stroke;
      const sw = (l.sw || 1) + gap * 2;
      const stroke = l.stroke || gap ? ` stroke="${strokeCol}" stroke-width="${round(l.stroke ? sw : gap * 2)}" stroke-linejoin="round"` : '';
      if (l.type === 'rect')
        return `<rect ${attrs} x="${round(l.x)}" y="${round(l.y)}" width="${round(l.w)}" height="${round(l.h)}" rx="${round(Math.min(l.radius || 0, l.w / 2, l.h / 2))}" fill="${fillOf(l.fill)}"${stroke}/>`;
      if (l.type === 'ellipse')
        return `<ellipse ${attrs} cx="${round(cx)}" cy="${round(cy)}" rx="${round(l.w / 2)}" ry="${round(l.h / 2)}" fill="${fillOf(l.fill)}"${stroke}/>`;
      if (l.type === 'poly')
        return `<polygon ${attrs} points="${l.pts.map(([px, py]) => `${round(l.x + px * l.w)},${round(l.y + py * l.h)}`).join(' ')}" fill="${fillOf(l.fill)}"${stroke}/>`;
      if (l.type === 'path')
        return `<path ${attrs} d="${root.Studio.paths ? root.Studio.paths.mapped(l) : ''}" fill="${fillOf(l.fill)}"${l.evenodd ? ' fill-rule="evenodd"' : ''}${stroke}${l.cap ? ` stroke-linecap="${l.cap}"` : ''}/>`;
      if (l.type === 'line')
        return `<line ${attrs} x1="${round(l.x)}" y1="${round(l.y)}" x2="${round(l.x + l.w)}" y2="${round(l.y + l.h)}" stroke="${ov ? ov.color : l.stroke}" stroke-width="${round((l.sw || 2) + gap * 2)}" stroke-linecap="${l.cap || 'round'}"/>`;
      if (l.type === 'image') {
        const cid = `${uid}c${gi++}`;
        const r = l.shape === 'ellipse' ? `<ellipse cx="${round(cx)}" cy="${round(cy)}" rx="${round(l.w / 2)}" ry="${round(l.h / 2)}"/>`
          : `<rect x="${round(l.x)}" y="${round(l.y)}" width="${round(l.w)}" height="${round(l.h)}" rx="${round(l.radius || 0)}"/>`;
        if (ov) return r.replace('/>', ` fill="${ov.color}"/>`);
        defs.push(`<clipPath id="${cid}">${r}</clipPath>`);
        return `<g ${attrs}><image clip-path="url(#${cid})" href="${escXml(l.src)}" x="${round(l.x)}" y="${round(l.y)}" width="${round(l.w)}" height="${round(l.h)}" preserveAspectRatio="xMidYMid slice"/></g>`;
      }
      if (l.type === 'text') {
        const lh = l.lh || 1.15, lines = wrap(l);
        const anchor = l.align === 'center' ? 'middle' : l.align === 'right' ? 'end' : 'start';
        const tx = l.align === 'center' ? l.x + l.w / 2 : l.align === 'right' ? l.x + l.w : l.x;
        const top = l.y + (l.size * lh - l.size) / 2 + l.size * 0.8;
        const col = ov ? ov.color : l.color;
        const fill = l.outline && !ov ? 'none' : col;
        const ow = (l.outline || 0) + gap * 2;
        const outline = ow ? ` stroke="${col}" stroke-width="${round(ow)}" stroke-linejoin="round"` : '';
        return `<text ${attrs} x="${round(tx)}" y="${round(top)}" font-family="'${escXml(l.font)}', ${fallbackFamily(l)}" font-size="${l.size}" font-weight="${l.weight || 400}"${l.italic ? ' font-style="italic"' : ''}${l.ls ? ` letter-spacing="${l.ls}"` : ''} fill="${fill}"${outline} text-anchor="${anchor}">${lines
          .map((t, i) => `<tspan x="${round(tx)}" dy="${i ? round(l.size * lh) : 0}">${escXml(t) || ' '}</tspan>`).join('')}</text>`;
      }
      return '';
    };
    const cuts = cutMap(doc);
    if (doc.bg) body.push(`<rect width="${doc.w}" height="${doc.h}" fill="${paint(doc.bg)}"/>`);
    for (const l of doc.layers) {
      if (l.hidden) continue;
      let extra = '';
      const cutters = cuts.get(layerRef(l)) || cuts.get(l.id);
      if (cutters) {
        const mid = `${uid}m${gi++}`;
        defs.push(`<mask id="${mid}" maskUnits="userSpaceOnUse" x="0" y="0" width="${doc.w}" height="${doc.h}"><rect x="0" y="0" width="${doc.w}" height="${doc.h}" fill="#ffffff"/>${cutters.map((c) => el(c, '', { color: '#000000', gap: c.cutGap || 0 })).join('')}</mask>`);
        extra = ` mask="url(#${mid})"`;
      }
      if (l.cut && l.cutOnly) continue;
      // masks must be applied on an un-rotated group so they stay in document space
      if (extra && l.rot) body.push(`<g${extra}>${el(l)}</g>`); else body.push(el(l, extra));
    }
    const fontsCss = opts.embedFonts ? `<style>@import url('${GOOGLE_FONTS_URL.replace(/&/g, '&amp;')}');</style>` : '';
    const notices=opts.omitAssetNotice?'':root.Studio.localAssetKit?.notice(doc);
    const metadata=[opts.metadata,notices].filter(Boolean).join('\n\n');
    const meta = metadata ? `<metadata>${escXml(metadata)}</metadata>` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${doc.w}" height="${doc.h}" viewBox="0 0 ${doc.w} ${doc.h}"${opts.cls ? ` class="${opts.cls}"` : ''}>${meta}${fontsCss}<defs>${defs.join('')}</defs>${body.join('')}</svg>`;
  }

  // ---------- Canvas renderer (PNG); uses the page's web fonts ----------
  async function ensureFonts(doc) {
    if (typeof document === 'undefined' || !document.fonts) return;
    const want = new Set(doc.layers.filter((l) => l.type === 'text').map((l) => `${l.italic ? 'italic ' : ''}${l.weight || 400} 40px "${l.font}"`));
    await Promise.all([...want].map((f) => document.fonts.load(f).catch(() => {})));
  }
  const loadImage = (src) => new Promise((ok, fail) => { const im = new Image(); im.onload = () => ok(im); im.onerror = fail; im.src = src; });
  function canvasPaint(ctx, f, x, y, w, h) {
    if (!f || typeof f === 'string') return f;
    const a = ((f.angle || 0) * Math.PI) / 180, cx = x + w / 2, cy = y + h / 2;
    const dx = (Math.cos(a) * w) / 2, dy = (Math.sin(a) * h) / 2;
    const g = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
    f.stops.forEach(([o, c]) => g.addColorStop(o, c));
    return g;
  }
  // Draw one layer onto ctx; ov = {color, gap} draws it as a solid silhouette (for cut-outs)
  function drawLayer(ctx, l, images, ov = null) {
    ctx.save();
    const cx = l.x + l.w / 2, cy = l.y + l.h / 2, gap = ov && ov.gap ? ov.gap : 0;
    if (l.rot) { ctx.translate(cx, cy); ctx.rotate((l.rot * Math.PI) / 180); ctx.translate(-cx, -cy); }
    if (!ov && l.opacity != null) ctx.globalAlpha = l.opacity;
    if (!ov && l.shadow) { ctx.shadowColor = l.shadow.color ? hexA(l.shadow.color, l.shadow.alpha ?? 0.25) : `rgba(0,0,0,${l.shadow.alpha ?? 0.25})`; ctx.shadowBlur = l.shadow.blur || 0; ctx.shadowOffsetY = l.shadow.y || 0; }
    const fillStroke = () => {
      if (l.fill) { ctx.fillStyle = ov ? ov.color : canvasPaint(ctx, l.fill, l.x, l.y, l.w, l.h); ctx.fill(l.evenodd ? 'evenodd' : 'nonzero'); }
      if (l.stroke || gap) { ctx.shadowColor = 'transparent'; ctx.strokeStyle = ov ? ov.color : l.stroke; ctx.lineWidth = l.stroke ? (l.sw || 1) + gap * 2 : gap * 2; ctx.lineJoin = 'round'; if (l.cap) ctx.lineCap = l.cap; ctx.stroke(); }
    };
    ctx.beginPath();
    if (l.type === 'rect') { ctx.roundRect(l.x, l.y, l.w, l.h, Math.min(l.radius || 0, l.w / 2, l.h / 2)); fillStroke(); }
    else if (l.type === 'ellipse') { ctx.ellipse(cx, cy, Math.abs(l.w / 2), Math.abs(l.h / 2), 0, 0, Math.PI * 2); fillStroke(); }
    else if (l.type === 'poly') { l.pts.forEach(([px, py], i) => ctx[i ? 'lineTo' : 'moveTo'](l.x + px * l.w, l.y + py * l.h)); ctx.closePath(); ctx.lineJoin = 'round'; fillStroke(); }
    else if (l.type === 'path' && root.Studio.paths) { root.Studio.paths.canvasPath(ctx, l); fillStroke(); }
    else if (l.type === 'line') { ctx.moveTo(l.x, l.y); ctx.lineTo(l.x + l.w, l.y + l.h); ctx.lineCap = l.cap || 'round'; ctx.strokeStyle = ov ? ov.color : l.stroke; ctx.lineWidth = (l.sw || 2) + gap * 2; ctx.stroke(); }
    else if (l.type === 'image' && (ov || images[l.id])) {
      if (l.shape === 'ellipse') ctx.ellipse(cx, cy, l.w / 2, l.h / 2, 0, 0, Math.PI * 2); else ctx.roundRect(l.x, l.y, l.w, l.h, l.radius || 0);
      if (ov) { ctx.fillStyle = ov.color; ctx.fill(); }
      else {
        const im = images[l.id];
        ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.clip();
        const s = Math.max(l.w / im.naturalWidth, l.h / im.naturalHeight), dw = im.naturalWidth * s, dh = im.naturalHeight * s;
        ctx.drawImage(im, cx - dw / 2, cy - dh / 2, dw, dh);
      }
    } else if (l.type === 'text') {
      const lh = l.lh || 1.15;
      ctx.font = `${l.italic ? 'italic ' : ''}${l.weight || 400} ${l.size}px "${l.font}"${l.fontFallback?", "+fallbackFamily(l):""}`;
      if ('letterSpacing' in ctx) ctx.letterSpacing = `${l.ls || 0}px`;
      ctx.textAlign = l.align === 'center' ? 'center' : l.align === 'right' ? 'right' : 'left';
      ctx.textBaseline = 'alphabetic';
      const tx = l.align === 'center' ? l.x + l.w / 2 : l.align === 'right' ? l.x + l.w : l.x;
      let y = l.y + (l.size * lh - l.size) / 2 + l.size * 0.8;
      const col = ov ? ov.color : l.color, ow = (l.outline || 0) + gap * 2;
      for (const t of wrap(l)) {
        if (ow) { ctx.strokeStyle = col; ctx.lineWidth = ow; ctx.lineJoin = 'round'; ctx.strokeText(t, tx, y); }
        if (!l.outline || ov) { ctx.fillStyle = col; ctx.fillText(t, tx, y); }
        y += l.size * lh;
      }
    }
    ctx.restore();
  }
  async function toCanvas(doc, scale = 1) {
    await ensureFonts(doc);
    const images = {};
    await Promise.all(doc.layers.filter((l) => l.type === 'image' && l.src).map(async (l) => { images[l.id] = await loadImage(l.src).catch(() => null); }));
    const c = document.createElement('canvas');
    c.width = Math.round(doc.w * scale); c.height = Math.round(doc.h * scale);
    const ctx = c.getContext('2d');
    ctx.scale(scale, scale);
    if (doc.bg) { ctx.fillStyle = canvasPaint(ctx, doc.bg, 0, 0, doc.w, doc.h); ctx.fillRect(0, 0, doc.w, doc.h); }
    const cuts = cutMap(doc);
    for (const l of doc.layers) {
      if (l.hidden || (l.cut && l.cutOnly)) continue;
      const cutters = cuts.get(layerRef(l)) || cuts.get(l.id);
      if (!cutters) { drawLayer(ctx, l, images); continue; }
      // draw the target alone, punch the cutters out of it (real transparency), then composite
      const off = document.createElement('canvas'); off.width = c.width; off.height = c.height;
      const o = off.getContext('2d'); o.scale(scale, scale);
      drawLayer(o, l, images);
      o.globalCompositeOperation = 'destination-out';
      for (const k of cutters) drawLayer(o, k, images, { color: '#000000', gap: k.cutGap || 0 });
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(off, 0, 0); ctx.restore();
    }
    return c;
  }
  // Load every studio font so text is measured and drawn with the real typefaces
  let fontsReady = null;
  function loadFonts() {
    if (typeof document === 'undefined' || !document.fonts) return Promise.resolve();
    if (fontsReady) return fontsReady;
    let link = document.querySelector('link[data-studio-fonts]');
    const sheetReady = new Promise((ok) => {
      if (!link) {
        link = document.createElement('link');
        link.rel = 'stylesheet'; link.href = GOOGLE_FONTS_URL; link.dataset.studioFonts = '1';
        document.head.append(link);
      } else if (link.sheet) return ok();
      link.addEventListener('load', ok, { once: true });
      link.addEventListener('error', ok, { once: true });
      setTimeout(ok, 8000);
    });
    // Ask for the faces only after their @font-face rules exist, otherwise the browser reports them "ready" without loading
    fontsReady = sheetReady.then(() => Promise.all(FONT_FAMILIES.flatMap((f) => [400, 700].map((w) => document.fonts.load(`${w} 40px "${f}"`).catch(() => {}))))).then(() => document.fonts.ready);
    return fontsReady;
  }
  function hexA(h, a) { const [r, g, b] = hexToRgb(h); return `rgba(${r},${g},${b},${a})`; }
  async function png(doc, scale = 1) {
    const c = await toCanvas(doc, scale);
    const blob=await new Promise((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error('PNG export failed'))), 'image/png'));
    const kit=root.Studio.localAssetKit,notice=kit?.notice(doc);
    return notice?kit.pngNotice(blob,notice):blob;
  }

  // ---------- layer helpers for generators ----------
  const L = {
    rect: (x, y, w, h, fill, o = {}) => ({ id: lid(), type: 'rect', name: o.name || 'Shape', x, y, w, h, fill, radius: 0, ...o }),
    ellipse: (x, y, w, h, fill, o = {}) => ({ id: lid(), type: 'ellipse', name: o.name || 'Circle', x, y, w, h, fill, ...o }),
    circle: (cx, cy, r, fill, o = {}) => ({ id: lid(), type: 'ellipse', name: o.name || 'Circle', x: cx - r, y: cy - r, w: r * 2, h: r * 2, fill, ...o }),
    poly: (x, y, w, h, pts, fill, o = {}) => ({ id: lid(), type: 'poly', name: o.name || 'Shape', x, y, w, h, pts, fill, ...o }),
    line: (x1, y1, x2, y2, stroke, sw = 3, o = {}) => ({ id: lid(), type: 'line', name: o.name || 'Line', x: x1, y: y1, w: x2 - x1, h: y2 - y1, stroke, sw, ...o }),
    text: (text, x, y, w, h, o = {}) => ({ id: lid(), type: 'text', name: o.name || String(text).slice(0, 24), text, x, y, w, h,
      font: 'Inter', size: 40, weight: 400, color: '#111111', align: 'left', lh: 1.15, ls: 0, ...o }),
    image: (src, x, y, w, h, o = {}) => ({ id: lid(), type: 'image', name: o.name || 'Photo', src, x, y, w, h, iw: o.iw || w, ih: o.ih || h, ...o }),
  };
  // Scale a list of layers from a source box into a target box (keeps editability)
  function place(layers, from, to) {
    const k = Math.min(to.w / from.w, to.h / from.h);
    const ox = to.x + (to.w - from.w * k) / 2, oy = to.y + (to.h - from.h * k) / 2;
    return layers.map((l) => {
      const n = { ...l, id: lid(), x: ox + (l.x - from.x) * k, y: oy + (l.y - from.y) * k, w: l.w * k, h: l.h * k };
      if (n.type === 'text') { n.size = Math.max(4, l.size * k); if (l.ls) n.ls = l.ls * k; if (l.outline) n.outline = l.outline * k; }
      if (n.sw) n.sw = l.sw * k;
      if (n.radius) n.radius = l.radius * k;
      if (n.shadow) n.shadow = { ...l.shadow, blur: (l.shadow.blur || 0) * k, y: (l.shadow.y || 0) * k };
      return n;
    });
  }
  const initials = (name) => {
    const words = String(name || 'S').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);
    return (words.length > 1 ? words[0][0] + words[words.length - 1][0] : (words[0] || 'S').slice(0, 2)).toUpperCase();
  };

  // Re-map a design from one palette to another (whole-design palette change).
  // Each colour moves with its nearest palette role, keeping tints and shades.
  function recolor(doc, from, to) {
    const roles = ['p', 's', 'a', 'd', 'l'].filter((k) => isHex(from[k]) && isHex(to[k]));
    const dist = (x, y) => { const a = hexToRgb(x), b = hexToRgb(y); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
    const map = (c) => {
      if (!isHex(c)) return c;
      let best = null, bd = Infinity;
      for (const k of roles) { const d = dist(c, from[k]); if (d < bd) { bd = d; best = k; } }
      if (!best || bd > 120) return c;
      const [r, g, b] = hexToRgb(c), [fr, fg, fb] = hexToRgb(from[best]), [tr, tg, tb] = hexToRgb(to[best]);
      return rgbToHex(tr + (r - fr), tg + (g - fg), tb + (b - fb));
    };
    const paint = (f) => (f && f.stops ? { ...f, stops: f.stops.map(([o, c]) => [o, map(c)]) } : map(f));
    return { ...doc, bg: paint(doc.bg), layers: doc.layers.map((l) => ({ ...l, fill: l.fill === undefined ? undefined : paint(l.fill), stroke: l.stroke && map(l.stroke), color: l.color && map(l.color) })) };
  }

  root.Studio = Object.assign(root.Studio || {}, {
    recolor,
    clamp, round, escXml, hash, rng, lid, isHex, mix, contrast, readableOn, luminance, lin, hexToRgb,
    PALETTES, palette, FONT_PAIRS, STYLE_FONTS, SCRIPT_FONT, FONT_FAMILIES, GOOGLE_FONTS_URL, fonts,
    ICONS, ICON_NAMES, iconFor, iconLayers, iconLayers3d, measure, wrap, fit, svg, toCanvas, png, ensureFonts, loadFonts, L, place, initials,
  });
})(typeof window !== 'undefined' ? window : globalThis);
