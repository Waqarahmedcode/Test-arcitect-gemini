/* Signaldesk Studio — template generators.
 * Every generator returns layered docs (see core.js), never flat images, so each
 * text, shape, icon and photo stays editable in the app and in Canva.
 */
(function (root) {
  'use strict';
  const S = root.Studio;
  const { L, lin, mix, readableOn, iconLayers, iconFor, fit, place, initials, clamp } = S;

  // ---------- shared context ----------
  function context(c, category) {
    const v = Math.max(0, Math.trunc(+c.variant || 0));
    const r = S.rng(`${c.brand}|${category}|${v}|${c.seed || 0}`);
    const pal = S.palette(c);
    const f = S.fonts(c, S.rng(`${c.brand}|fonts|${c.seed || 0}|${v}`));
    const entries = (c.entries && c.entries.length ? c.entries : [{ title: 'Feature', detail: 'Describe the benefit.' }]).slice(0, 6);
    const photos = (c.photos || []).filter((p) => p && p.src);
    const words = `${c.brand} ${c.headline} ${c.audience} ${c.prompt || ''}`;
    return { c, v, r, pal, f, entries, photos, words, brand: c.brand || 'Brand', icon: iconFor(words, c.brand) };
  }
  const up = (f, t) => (f.upper ? String(t).toUpperCase() : String(t));
  const Hd = (ctx, text, x, y, w, h, o = {}) =>
    fit(L.text(up(ctx.f, text), x, y, w, h, { font: ctx.f.h, weight: ctx.f.hw, size: o.size || 96, lh: o.lh || 1.05, ls: ctx.f.track || 0, color: o.color || ctx.pal.d, align: o.align || 'left', name: o.name || 'Headline', ...o }), o.min || 18);
  const Bd = (ctx, text, x, y, w, h, o = {}) =>
    fit(L.text(text, x, y, w, h, { font: ctx.f.b, weight: ctx.f.bw, size: o.size || 30, lh: o.lh || 1.4, color: o.color || mix(ctx.pal.d, '#ffffff', 0.25), align: o.align || 'left', name: o.name || 'Body', ...o }), o.min || 12);
  const label = (ctx, text, x, y, w, o = {}) =>
    L.text(String(text).toUpperCase(), x, y, w, (o.size || 20) * 1.4, { font: ctx.f.b, weight: 700, size: o.size || 20, ls: o.ls ?? 4, color: o.color || ctx.pal.p, align: o.align || 'left', name: o.name || 'Label', ...o });
  function button(ctx, text, x, y, o = {}) {
    const size = o.size || 26, w = o.w || Math.max(size * 8, S.measure(text, { font: ctx.f.b, size, weight: 700 }) * 1.12 + size * 2.6), h = size * 2.3;
    const bx = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
    const fill = o.fill || ctx.pal.p;
    return [
      L.rect(bx, y, w, h, fill, { radius: o.radius ?? h / 2, name: 'Button', shadow: o.shadow === false ? undefined : { blur: 24, y: 10, alpha: 0.18, color: ctx.pal.d } }),
      L.text(text, bx, y + (h - size * 1.2) / 2, w, size * 1.2, { font: ctx.f.b, weight: 700, size, lh: 1.2, color: o.color || readableOn(fill), align: 'center', name: 'Button label' }),
    ];
  }
  // Procedural "studio" artwork: gradient panel with soft lit shapes and an icon
  function art(ctx, x, y, w, h, o = {}) {
    const { pal, r } = ctx, rad = o.radius ?? Math.min(w, h) * 0.06, out = [];
    out.push(L.rect(x, y, w, h, lin(r.range(20, 70), o.from || pal.s, o.to || mix(pal.p, '#ffffff', 0.35)), { radius: rad, name: 'Art panel' }));
    const m = Math.min(w, h);
    const big = m * r.range(0.42, 0.6);
    out.push(L.circle(x + w * r.range(0.55, 0.72), y + h * r.range(0.35, 0.6), big / 2, lin(135, mix(pal.p, '#ffffff', 0.2), pal.p), { name: 'Orb', shadow: { blur: m * 0.08, y: m * 0.04, alpha: 0.28, color: pal.d } }));
    out.push(L.circle(x + w * r.range(0.18, 0.32), y + h * r.range(0.62, 0.8), m * 0.11, lin(120, '#ffffff', pal.s), { name: 'Small orb', opacity: 0.9 }));
    out.push(L.rect(x + w * 0.1, y + h * 0.12, m * 0.34, m * 0.34, lin(160, mix(pal.a, '#ffffff', 0.25), pal.a), { radius: m * 0.08, rot: r.range(-18, 18), name: 'Tile', shadow: { blur: m * 0.06, y: m * 0.03, alpha: 0.22, color: pal.d } }));
    if (o.icon !== false) {
      const s = m * 0.2;
      out.push(...iconLayers(o.iconName || ctx.icon, x + w * 0.1 + m * 0.07, y + h * 0.12 + m * 0.07, s, { main: '#ffffff', accent: pal.d, cut: pal.a }, 'Icon'));
    }
    return out;
  }
  function photoOrArt(ctx, i, x, y, w, h, o = {}) {
    const p = ctx.photos[i % Math.max(ctx.photos.length, 1)];
    if (p) return [L.image(p.src, x, y, w, h, { iw: p.iw, ih: p.ih, radius: o.radius ?? Math.min(w, h) * 0.05, shape: o.shape, credit: p.credit, name: 'Photo' })];
    return art(ctx, x, y, w, h, o);
  }
  function badgeIcon(ctx, name, x, y, size, style = '3d') {
    const { pal } = ctx;
    if (style === '3d') {
      const dark = mix(pal.p, '#000000', 0.38);
      return [
        L.rect(x, y + size * 0.06, size, size, dark, { radius: size * 0.28, name: 'Icon tile depth', shadow: { blur: size * 0.3, y: size * 0.14, alpha: 0.32, color: pal.d } }),
        L.rect(x, y, size, size, lin(150, mix(pal.p, '#ffffff', 0.28), mix(pal.p, '#000000', 0.1)), { radius: size * 0.28, name: 'Icon tile' }),
        L.rect(x + size * 0.14, y + size * 0.06, size * 0.72, size * 0.16, '#ffffff', { radius: size * 0.08, opacity: 0.2, name: 'Gloss' }),
        ...S.iconLayers3d(name, x + size * 0.2, y + size * 0.17, size * 0.6, { main: '#ffffff', tint: pal.s, accent: pal.a, cut: pal.p, depth: mix(pal.p, '#000000', 0.45) }, 'Icon'),
      ];
    }
    if (style === 'clay') return [
      L.rect(x, y, size, size, lin(160, mix(pal.s, '#ffffff', 0.55), pal.s), { radius: size * 0.34, name: 'Clay tile', shadow: { blur: size * 0.35, y: size * 0.16, alpha: 0.22, color: pal.p } }),
      L.ellipse(x + size * 0.18, y + size * 0.08, size * 0.5, size * 0.16, '#ffffff', { opacity: 0.55, name: 'Soft light' }),
      ...S.iconLayers3d(name, x + size * 0.2, y + size * 0.18, size * 0.6, { main: pal.p, accent: pal.a, cut: pal.s, depth: mix(pal.p, '#000000', 0.3) }, 'Icon'),
    ];
    if (style === 'solid') return [L.rect(x, y, size, size, pal.p, { radius: size * 0.28, name: 'Icon tile' }), ...iconLayers(name, x + size * 0.2, y + size * 0.2, size * 0.6, { main: '#ffffff', accent: pal.a, cut: pal.p }, 'Icon')];
    if (style === 'circle') return [L.circle(x + size / 2, y + size / 2, size / 2, pal.d, { name: 'Icon badge' }), ...iconLayers(name, x + size * 0.22, y + size * 0.22, size * 0.56, { main: pal.s, accent: pal.a, cut: pal.d }, 'Icon')];
    if (style === 'plain') return iconLayers(name, x, y, size, { main: pal.p, accent: pal.a, cut: pal.l }, 'Icon');
    return [L.rect(x, y, size, size, pal.s, { radius: size * 0.3, name: 'Icon tile' }), ...iconLayers(name, x + size * 0.2, y + size * 0.2, size * 0.6, { main: pal.p, accent: pal.a, cut: pal.s }, 'Icon')];
  }
  const doc = (w, h, bg, layers, name) => ({ w, h, bg, name, layers: layers.flat().filter(Boolean) });
  const short = (t, n) => { const w = String(t).split(/\s+/); return w.length > n ? w.slice(0, n).join(' ') : String(t); };
  function distinctIcons(ctx, n) {
    const out = [];
    for (const e of ctx.entries) { const k = iconFor(`${e.title} ${e.detail}`, e.title); if (!out.includes(k)) out.push(k); }
    if (!out.includes(ctx.icon)) out.unshift(ctx.icon);
    const rest = S.ICON_NAMES.filter((k) => !out.includes(k)).sort((a, b) => S.hash(ctx.brand + a + (ctx.c.seed || 0)) - S.hash(ctx.brand + b + (ctx.c.seed || 0)));
    return out.concat(rest).slice(0, n);
  }

  // ---------- SOCIAL ----------
  const SOCIAL_SIZES = [['post', 'Square post', 1080, 1080], ['story', 'Story / Reel cover', 1080, 1920], ['portrait', 'Portrait / carousel', 1080, 1350], ['banner', 'Link banner', 1200, 628]];
  function socialConcept(ctx,W,H,kind){
    const d=ctx.c.aiSocialPlan;
    const hex=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
    if(!d||!['split-studio','stacked-cover','typographic-frame','spotlight','feature-tiles','asymmetric-card'].includes(d.layout)||!['flat','outline','depth','light-frame'].includes(d.surface)||![d.bg,d.ink,d.accent].every(hex))return null;
    const M=Math.min(W,H), p=M*.075, wide=W/H>1.4;
    const brand=ctx.c.brand||'Brand',bg=ctx.c.aiPaletteOverride?ctx.pal.l:d.bg,
      accent=ctx.c.accent&&hex(ctx.c.accent)?ctx.c.accent:(ctx.c.aiPaletteOverride?ctx.pal.p:d.accent);
    const rel=x=>{const rgb=x.slice(1).match(/../g).map(h=>parseInt(h,16)/255).map(z=>z<=.04045?z/12.92:((z+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722};
    const l1=rel(bg),l2=rel(d.ink),contrast=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);
    const ink=!ctx.c.aiPaletteOverride&&contrast>=4.5?d.ink:readableOn(bg);
    const artCtx={...ctx,pal:{...ctx.pal,p:accent,s:mix(accent,bg,.6),a:mix(accent,ink,.25),d:ink}};
    let box,media,align='left',shapes=[];
    if(d.layout==='split-studio'){box=[p,p,W*.49-p,H-2*p];media=[W*.53,p,W*.47-p,H-2*p];}
    else if(d.layout==='stacked-cover'){box=[p,p,W-2*p,H*.50-p];media=[p,H*.53,W-2*p,H*.47-p];align='center';}
    else if(d.layout==='typographic-frame'){box=[p*1.6,H*.14,W-p*3.2,H*.72];align='center';}
    else if(d.layout==='spotlight'){box=wide?[W*.44,p,W*.56-p,H-2*p]:[p,H*.54,W-2*p,H*.46-p];media=wide?[p,p,W*.36,H-2*p]:[W*.19,p,W*.62,H*.40];align=wide?'left':'center';}
    else if(d.layout==='feature-tiles'){box=[p,p,W-2*p,H*.56-p];const w=(W-4*p)/3;for(let i=0;i<3;i++){const n=Math.min(w,H*.24);shapes.push(...badgeIcon(artCtx,ctx.icon,p+i*(w+p),H*.66,n,d.surface==='depth'?'3d':'solid'));}}
    else {box=[W*.31,H*.14,W*.62,H*.73];media=[p,H*.2,W*.19,H*.62];}
    if(media)shapes.push(...photoOrArt(artCtx,0,...media,{radius:d.layout==='spotlight'?Math.min(media[2],media[3])*.22:p*.26}));
    if(d.surface==='outline'||d.layout==='typographic-frame')shapes.unshift(L.rect(p*.55,p*.55,W-p*1.1,H-p*1.1,null,{stroke:accent,sw:Math.max(2,p*.05),radius:p*.35,name:'Editable frame'}));
    if(d.surface==='light-frame')shapes.unshift(L.rect(p*.45,p*.45,W-p*.9,H-p*.9,null,{stroke:mix(accent,bg,.38),sw:Math.max(3,p*.15),radius:p*.5,name:'Soft frame'}));
    if(d.surface==='depth'&&!media&&d.layout!=='feature-tiles')shapes.unshift(L.rect(p*.9,p*.9,W-p*1.8,H-p*1.8,bg,{radius:p*.45,shadow:{blur:p*.45,y:p*.2,alpha:.23,color:ink},name:'Layered inset'}));
    const [x,y,w,h]=box,space=Math.min(M,h);
    return doc(W,H,bg,[...shapes,
      label(ctx,brand,x,y+h*.04,w,{color:ink,align,size:Math.max(12,space*.048),name:'Brand name'}),
      Hd(ctx,ctx.c.headline||brand,x,y+h*.19,w,h*.40,{color:ink,align,size:Math.min(M*.115,space*.20)}),
      Bd(ctx,ctx.c.description||'',x,y+h*.63,w,h*.22,{color:ink,align,size:Math.max(12,space*.061)}),
      label(ctx,ctx.c.cta||'',x,y+h*.91,w,{color:ink,align,size:Math.max(12,space*.042),name:'Call to action'})
    ],kind);
  }
  function socialLayout(ctx, W, H, kind) {
    const ai = socialConcept(ctx,W,H,kind);if(ai)return ai;
    const { pal, c, v } = ctx, m = Math.round(Math.min(W, H) * 0.075), wide = W / H > 1.3, tall = H / W > 1.5;
    switch (v % 6) {
      case 0: { // Editorial split
        const art0 = wide ? photoOrArt(ctx, 0, W * 0.52, m, W * 0.48 - m, H - 2 * m) : photoOrArt(ctx, 0, m, H * (tall ? 0.52 : 0.5), W - 2 * m, H * (tall ? 0.48 : 0.5) - m);
        const tw = wide ? W * 0.46 - m : W - 2 * m, th = wide ? H : H * (tall ? 0.52 : 0.5);
        return doc(W, H, pal.l, [
          label(ctx, c.audience, m, m, tw, { size: Math.round(m * 0.28) }),
          Hd(ctx, c.headline, m, m * 1.7, tw, th * 0.44, { size: Math.round(Math.min(W, H) * 0.1) }),
          Bd(ctx, c.description, m, m * 1.7 + th * 0.46, tw * 0.95, th * (wide ? 0.2 : 0.16), { size: Math.round(Math.min(W, H) * 0.028) }),
          button(ctx, c.cta, m, m * 1.7 + th * (wide ? 0.7 : 0.64), { size: Math.round(Math.min(W, H) * 0.024) }),
          art0,
        ], kind);
      }
      case 1: { // Bold type
        const fg = readableOn(pal.p, pal.d, '#ffffff');
        return doc(W, H, lin(135, pal.p, mix(pal.p, pal.d, 0.35)), [
          L.text(initials(c.brand), -W * 0.05, H * 0.08, W * 1.1, H * 0.7, { font: ctx.f.h, weight: ctx.f.hw, size: Math.round(Math.min(W, H) * 0.62), color: fg, outline: 3, opacity: 0.18, align: 'center', lh: 1, name: 'Background initials' }),
          L.circle(W - m * 1.6, m * 1.6, m * 0.9, pal.a, { name: 'Accent dot' }),
          label(ctx, c.brand, m, m, W - 3 * m, { color: fg, size: Math.round(m * 0.3) }),
          Hd(ctx, String(c.headline).toUpperCase(), m, H * (tall ? 0.24 : 0.22), W - 2 * m, H * 0.46, { size: Math.round(W * (tall ? 0.2 : 0.15)), color: fg, lh: 0.95 }),
          L.rect(m, H * 0.72, W * 0.18, 8, pal.a, { name: 'Rule' }),
          Bd(ctx, c.cta + ' →', m, H * 0.76, W - 2 * m, H * 0.12, { color: fg, size: Math.round(Math.min(W, H) * 0.034), weight: 700 }),
        ], kind);
      }
      case 2: { // Photo card
        return doc(W, H, pal.d, [
          photoOrArt(ctx, 0, 0, 0, W, H, { radius: 0, icon: false, from: mix(pal.p, pal.d, 0.2), to: pal.s }),
          L.rect(0, H * 0.45, W, H * 0.55, pal.d, { opacity: 0.72, name: 'Shade' }),
          L.rect(m, m, Math.min(W * 0.5, 360), 64, '#ffffff', { radius: 32, name: 'Brand chip', opacity: 0.92 }),
          L.text(c.brand, m, m + 16, Math.min(W * 0.5, 360), 34, { font: ctx.f.b, weight: 700, size: 26, color: pal.d, align: 'center', name: 'Brand' }),
          Hd(ctx, c.headline, m, H * 0.52, W - 2 * m, H * 0.26, { color: '#ffffff', size: Math.round(Math.min(W, H) * 0.09) }),
          Bd(ctx, c.description, m, H * 0.79, W - 2 * m, H * 0.1, { color: mix('#ffffff', pal.s, 0.3), size: Math.round(Math.min(W, H) * 0.026) }),
        ], kind);
      }
      case 3: { // Quote
        return doc(W, H, pal.s, [
          L.text('“', m * 0.6, m * 0.2, W * 0.4, H * 0.3, { font: ctx.f.h, weight: 700, size: Math.round(Math.min(W, H) * 0.42), color: pal.p, opacity: 0.35, lh: 1, name: 'Quote mark' }),
          Hd(ctx, c.description, m, H * 0.24, W - 2 * m, H * 0.46, { size: Math.round(Math.min(W, H) * 0.06), color: pal.d, lh: 1.15, align: wide ? 'left' : 'center' }),
          L.line(wide ? m : W / 2 - 50, H * 0.74, wide ? m + 100 : W / 2 + 50, H * 0.74, pal.p, 5, { name: 'Divider' }),
          L.text(c.brand, m, H * 0.77, W - 2 * m, 48, { font: ctx.f.h, weight: ctx.f.hw, size: Math.round(Math.min(W, H) * 0.035), color: pal.d, align: wide ? 'left' : 'center', name: 'Attribution' }),
          label(ctx, c.audience, m, H * 0.77 + 56, W - 2 * m, { align: wide ? 'left' : 'center', size: Math.round(m * 0.24) }),
        ], kind);
      }
      case 4: { // Promo badge
        const bs = Math.min(W, H) * 0.32;
        return doc(W, H, pal.d, [
          L.circle(W * 0.85, H * 0.1, Math.min(W, H) * 0.35, pal.p, { opacity: 0.35, name: 'Glow' }),
          L.poly(W - m - bs, m, bs, bs, starBurst(), pal.a, { rot: -12, name: 'Badge', shadow: { blur: 30, y: 12, alpha: 0.35 } }),
          L.text('NEW', W - m - bs, m + bs * 0.38, bs, bs * 0.3, { font: ctx.f.h, weight: ctx.f.hw, size: Math.round(bs * 0.22), color: readableOn(pal.a), align: 'center', rot: -12, name: 'Badge text' }),
          label(ctx, c.brand, m, m, W * 0.5, { color: mix(pal.a, '#ffffff', 0.55), size: Math.round(m * 0.3) }),
          Hd(ctx, c.headline, m, H * (tall ? 0.26 : 0.36), W - 2 * m, H * (tall ? 0.34 : 0.3), { color: '#ffffff', size: Math.round(W * (tall ? 0.14 : 0.1)) }),
          ...ctx.entries.slice(0, 3).flatMap((e, i) => {
            const y = H * (tall ? 0.64 : 0.68) + i * Math.min(W, H) * 0.065;
            return [L.circle(m + 10, y + 16, 9, pal.a, { name: 'Bullet' }), L.text(e.title, m + 34, y, W - 3 * m, 36, { font: ctx.f.b, weight: 600, size: Math.round(Math.min(W, H) * 0.028), color: '#ffffff', name: 'Point' })];
          }),
          button(ctx, c.cta, m, H - m - Math.min(W, H) * 0.06, { fill: pal.a, size: Math.round(Math.min(W, H) * 0.024) }),
        ], kind);
      }
      default: { // Feature list
        const names = distinctIcons(ctx, 3), rowH = (H - m * 2) * (tall ? 0.14 : 0.17), top = H * (tall ? 0.36 : wide ? 0.34 : 0.33);
        return doc(W, H, lin(160, pal.l, pal.s), [
          label(ctx, c.brand, m, m, W - 2 * m, { size: Math.round(m * 0.28) }),
          Hd(ctx, c.headline, m, m * 1.7, W - 2 * m, H * (tall ? 0.2 : 0.18), { size: Math.round(W * (tall ? 0.11 : 0.075)) }),
          ...ctx.entries.slice(0, 3).flatMap((e, i) => {
            const y = top + i * (rowH + 16), s = rowH * 0.62;
            return [
              L.rect(m, y, W - 2 * m, rowH, '#ffffff', { radius: 24, name: 'Card', shadow: { blur: 30, y: 10, alpha: 0.08, color: pal.d } }),
              ...badgeIcon(ctx, names[i], m + rowH * 0.19, y + rowH * 0.19, s, '3d'),
              L.text(e.title, m + rowH * 0.19 + s + 26, y + rowH * 0.18, W - 2 * m - s - rowH * 0.5, rowH * 0.3, { font: ctx.f.h, weight: ctx.f.hw, size: Math.round(rowH * 0.2), color: pal.d, name: 'Feature title' }),
              Bd(ctx, e.detail, m + rowH * 0.19 + s + 26, y + rowH * 0.5, W - 2 * m - s - rowH * 0.6, rowH * 0.38, { size: Math.round(rowH * 0.13) }),
            ];
          }),
          button(ctx, c.cta, m, H - m - Math.min(W, H) * 0.07, { size: Math.round(Math.min(W, H) * 0.024) }),
        ], kind);
      }
    }
  }
  function starBurst(n = 14) {
    const p = [];
    for (let i = 0; i < n * 2; i++) { const r = i % 2 ? 0.4 : 0.5, a = (i * Math.PI) / n - Math.PI / 2; p.push([S.round(0.5 + r * Math.cos(a), 4), S.round(0.5 + r * Math.sin(a), 4)]); }
    return p;
  }

  // ---------- LOGO (name-based) ----------
  const LOGO_VARIANTS = ['Monogram', 'Abstract mark', 'Emblem', 'Wordmark', 'Icon stack', 'Crest', 'Lettermark', 'Script wordmark'];
  function logoMark(ctx, x, y, s, inverse = false) {
    const { pal, c, v } = ctx, ink = inverse ? pal.l : pal.d, ini = initials(c.brand);
    if (v % 8 === 6) return [ // Lettermark: one bold letter
      L.rect(x + s * 0.06, y + s * 0.06, s * 0.88, s * 0.88, null, { stroke: pal.p, sw: s * 0.035, radius: s * 0.12, name: 'Letter frame' }),
      L.text(ini[0], x, y + s * 0.12, s, s * 0.76, { font: ctx.f.h, weight: ctx.f.hw, size: Math.round(s * 0.7), color: ink, align: 'center', lh: 1.05, name: 'Lettermark' }),
      L.rect(x + s * 0.3, y + s * 0.8, s * 0.4, s * 0.05, pal.a, { name: 'Accent bar' }),
    ];
    if (v % 8 === 7) return [ // Script wordmark mark: script initial in a ring
      L.circle(x + s / 2, y + s / 2, s / 2, lin(135, pal.s, mix(pal.s, pal.p, 0.25)), { name: 'Mark circle' }),
      L.text(ini[0], x, y + s * 0.14, s, s * 0.7, { font: S.SCRIPT_FONT, size: Math.round(s * 0.5), color: pal.p, align: 'center', lh: 1.35, name: 'Script letter' }),
    ];
    switch (v % 6) {
      case 0: return [
        L.circle(x + s / 2, y + s / 2, s / 2, lin(135, pal.p, mix(pal.p, pal.d, 0.3)), { name: 'Mark circle' }),
        L.ellipse(x + s * 0.07, y + s * 0.07, s * 0.86, s * 0.86, null, { stroke: mix(pal.p, '#ffffff', 0.55), sw: s * 0.012, name: 'Inner ring' }),
        L.text(ini, x, y + s * 0.26, s, s * 0.5, { font: ctx.f.h, weight: ctx.f.hw, size: Math.round(s * (ini.length > 1 ? 0.38 : 0.48)), color: '#ffffff', align: 'center', lh: 1.1, name: 'Monogram' }),
      ];
      case 1: { // Abstract mark, generated from the brand name
        const r = S.rng('mark' + c.brand + (c.seed || 0)), g = s / 2, colors = [pal.p, pal.a, ink, mix(pal.p, '#ffffff', 0.4)], out = [];
        for (let i = 0; i < 4; i++) {
          const cx = x + (i % 2) * g, cy = y + Math.floor(i / 2) * g, col = colors[(i + S.hash(c.brand)) % 4], k = r.int(4);
          if (k === 0) out.push(L.circle(cx + g / 2, cy + g / 2, g * 0.46, col, { name: 'Mark part' }));
          else if (k === 1) out.push(L.rect(cx + g * 0.04, cy + g * 0.04, g * 0.92, g * 0.92, col, { radius: g * 0.22, name: 'Mark part' }));
          else if (k === 2) out.push(L.poly(cx + g * 0.04, cy + g * 0.04, g * 0.92, g * 0.92, r.pick([[[0, 0], [1, 0], [0, 1]], [[1, 0], [1, 1], [0, 1]], [[0, 0], [1, 1], [0, 1]], [[0, 0], [1, 0], [1, 1]]]), col, { name: 'Mark part' }));
          else out.push(L.poly(cx + g * 0.04, cy + g * 0.04, g * 0.92, g * 0.92, quarter(r.int(4)), col, { name: 'Mark part' }));
        }
        return out;
      }
      case 2: return [
        L.circle(x + s / 2, y + s / 2, s / 2, pal.d, { name: 'Emblem' }),
        L.ellipse(x + s * 0.06, y + s * 0.06, s * 0.88, s * 0.88, null, { stroke: pal.a, sw: s * 0.018, name: 'Emblem ring' }),
        ...iconLayers(ctx.icon, x + s * 0.3, y + s * 0.16, s * 0.4, { main: pal.s, accent: pal.a, cut: pal.d }, 'Emblem icon'),
        L.rect(x - s * 0.06, y + s * 0.6, s * 1.12, s * 0.18, pal.a, { radius: s * 0.02, name: 'Ribbon' }),
        L.text(String(c.brand).toUpperCase(), x - s * 0.04, y + s * 0.625, s * 1.08, s * 0.13, { font: ctx.f.h, weight: ctx.f.hw, size: Math.round(s * 0.08), color: readableOn(pal.a), align: 'center', ls: 2, name: 'Ribbon text' }),
        L.text('EST. ' + new Date().getFullYear(), x, y + s * 0.82, s, s * 0.08, { font: ctx.f.b, weight: 700, size: Math.round(s * 0.05), color: readableOn(pal.d, pal.p, pal.s), align: 'center', ls: 4, name: 'Established' }),
      ];
      case 3: return [
        L.rect(x + s * 0.1, y + s * 0.1, s * 0.8, s * 0.8, pal.p, { radius: s * 0.2, name: 'Letter tile' }),
        L.text(ini[0], x + s * 0.1, y + s * 0.22, s * 0.8, s * 0.56, { font: ctx.f.h, weight: ctx.f.hw, size: Math.round(s * 0.52), color: readableOn(pal.p), align: 'center', lh: 1.05, name: 'Letter' }),
        L.circle(x + s * 0.82, y + s * 0.82, s * 0.09, pal.a, { name: 'Dot' }),
      ];
      case 4: return [
        L.rect(x, y, s, s, lin(140, mix(pal.p, '#ffffff', 0.15), pal.p), { radius: s * 0.26, name: 'Icon tile', shadow: { blur: s * 0.08, y: s * 0.04, alpha: 0.25, color: pal.d } }),
        ...iconLayers(ctx.icon, x + s * 0.2, y + s * 0.2, s * 0.6, { main: '#ffffff', accent: pal.a, cut: pal.p }, 'Logo icon'),
      ];
      default: return [
        L.poly(x + s * 0.1, y, s * 0.8, s, [[0.5, 0], [1, 0.14], [0.95, 0.62], [0.5, 1], [0.05, 0.62], [0, 0.14]], pal.p, { name: 'Shield' }),
        L.poly(x + s * 0.18, y + s * 0.08, s * 0.64, s * 0.84, [[0.5, 0], [1, 0.14], [0.95, 0.62], [0.5, 1], [0.05, 0.62], [0, 0.14]], null, { stroke: pal.a, sw: s * 0.015, name: 'Shield line' }),
        L.text(ini, x + s * 0.1, y + s * 0.3, s * 0.8, s * 0.36, { font: ctx.f.h, weight: ctx.f.hw, size: Math.round(s * 0.3), color: '#ffffff', align: 'center', lh: 1.1, name: 'Crest initials' }),
        L.poly(x + s * 0.42, y + s * 0.1, s * 0.16, s * 0.16, starPoly(), pal.a, { name: 'Crest star' }),
      ];
    }
  }
  function quarter(k) {
    const pts = [[0, 0]];
    for (let i = 0; i <= 12; i++) { const a = (i / 12) * (Math.PI / 2); pts.push([S.round(Math.cos(a), 4), S.round(Math.sin(a), 4)]); }
    const rot = { 0: (p) => p, 1: ([a, b]) => [1 - a, b], 2: ([a, b]) => [1 - a, 1 - b], 3: ([a, b]) => [a, 1 - b] }[k];
    return pts.map(rot);
  }
  function starPoly() { const p = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.2 : 0.5, a = (i * Math.PI) / 5 - Math.PI / 2; p.push([S.round(0.5 + r * Math.cos(a), 4), S.round(0.5 + r * Math.sin(a), 4)]); } return p; }
  function wordmark(ctx, x, y, w, h, o = {}) {
    const { c, pal, v } = ctx, styles = [{ ls: 2 }, { ls: 0 }, { ls: 6, upper: true }, { ls: -1 }, { ls: 1 }, { ls: 8, upper: true }, { ls: 12, upper: true }, { ls: 0, script: true }][v % 8];
    const text = styles.upper || ctx.f.upper ? String(c.brand).toUpperCase() : c.brand;
    return [
      fit(L.text(text, x, y, w, h * 0.68, { font: styles.script ? S.SCRIPT_FONT : ctx.f.h, weight: styles.script ? 400 : ctx.f.hw, size: Math.round(h * 0.6), ls: styles.ls, color: o.color || pal.d, align: o.align || 'center', lh: 1.05, name: 'Wordmark' }), 14),
      L.text(String(c.audience || '').toUpperCase(), x, y + h * 0.72, w, h * 0.22, { font: ctx.f.b, weight: 600, size: Math.round(h * 0.13), ls: Math.round(h * 0.04), color: o.sub || pal.p, align: o.align || 'center', name: 'Tagline' }),
    ];
  }
  function logo(ctx) {
    const { pal } = ctx, inv = { ...ctx, pal: { ...pal, d: pal.l } };
    return [
      { key: 'logo-primary', label: 'Primary logo', doc: doc(1080, 1080, pal.l, [logoMark(ctx, 340, 190, 400), wordmark(ctx, 120, 650, 840, 200)], 'Primary logo') },
      { key: 'logo-reversed', label: 'Reversed (dark)', doc: doc(1080, 1080, pal.d, [logoMark(inv, 340, 190, 400, true), wordmark(inv, 120, 650, 840, 200, { color: pal.l, sub: pal.a })], 'Reversed logo') },
      { key: 'logo-horizontal', label: 'Horizontal lockup', doc: doc(1600, 600, '#ffffff', [logoMark(ctx, 120, 150, 300), wordmark(ctx, 470, 190, 1010, 230, { align: 'left' })], 'Horizontal logo') },
      { key: 'logo-mark', label: 'Icon / favicon', doc: doc(1080, 1080, pal.s, [logoMark(ctx, 190, 190, 700)], 'Logo mark') },
      { key: 'logo-sheet', label: 'Brand sheet', doc: brandSheet(ctx), },
    ];
  }
  function brandSheet(ctx) {
    const { pal, f, c } = ctx, W = 1600, H = 1000, sw = [pal.p, pal.a, pal.d, pal.s, pal.l];
    return doc(W, H, '#ffffff', [
      label(ctx, 'Brand guidelines', 80, 70, 600, { size: 22 }),
      L.text(c.brand, 80, 110, 900, 90, { font: f.h, weight: f.hw, size: 72, color: pal.d, name: 'Brand name' }),
      logoMark(ctx, 1240, 70, 260),
      ...sw.flatMap((col, i) => [
        L.rect(80 + i * 290, 380, 260, 260, col, { radius: 28, name: 'Swatch', stroke: col === '#ffffff' || col === pal.l ? '#e5e5e5' : undefined, sw: 2 }),
        L.text(col.toUpperCase(), 80 + i * 290, 660, 260, 34, { font: 'Space Grotesk', weight: 700, size: 26, color: pal.d, name: 'Hex' }),
      ]),
      L.text('Aa', 80, 760, 200, 160, { font: f.h, weight: f.hw, size: 130, color: pal.d, lh: 1, name: 'Type sample' }),
      L.text(`Headings — ${f.h}\nBody — ${f.b}`, 320, 790, 800, 120, { font: f.b, size: 32, lh: 1.5, color: pal.d, name: 'Type names' }),
    ], 'Brand sheet');
  }

  // ---------- T-SHIRT ----------
  const TSHIRT_VARIANTS = ['Vintage badge', 'Bold stack', 'Retro sunset', 'Minimal line', 'Varsity', 'Streetwear', 'Retro gym'];
  function tshirtPrint(ctx, ink) {
    const { c, v, f, r } = ctx, W = 1500, H = 1800, out = [], name = String(c.brand), year = new Date().getFullYear();
    const T = (text, x, y, w, h, o) => fit(L.text(text, x, y, w, h, { font: f.h, weight: f.hw, align: 'center', lh: 1, color: ink.main, ...o }), 12);
    if (v % 7 === 6 && S.retroGym) return S.retroGym(ctx, { ...ink, onAccent: readableOn(ink.accent) });
    switch (v % 7) {
      case 0: // Vintage badge
        out.push(L.ellipse(150, 250, 1200, 1200, null, { stroke: ink.main, sw: 22, name: 'Outer ring' }), L.ellipse(205, 305, 1090, 1090, null, { stroke: ink.accent, sw: 8, name: 'Inner ring' }));
        out.push(...iconLayers(ctx.icon, 600, 380, 300, { main: ink.accent, accent: ink.main, cut: ink.cut }, 'Badge icon'));
        out.push(T(name.toUpperCase(), 230, 720, 1040, 230, { size: 200, ls: 6, name: 'Badge name' }));
        out.push(L.rect(170, 990, 1160, 150, ink.accent, { radius: 10, name: 'Ribbon' }), T(short(c.headline, 4).toUpperCase(), 210, 1025, 1080, 90, { size: 72, color: ink.cut, font: ctx.f.b, weight: 800, ls: 4, name: 'Ribbon text' }));
        out.push(L.poly(320, 1200, 90, 90, starPoly(), ink.main, { name: 'Star' }), L.poly(1090, 1200, 90, 90, starPoly(), ink.main, { name: 'Star' }));
        out.push(T(`EST. ${year}`, 450, 1210, 600, 80, { size: 60, font: ctx.f.b, weight: 700, ls: 10, name: 'Established' }));
        break;
      case 1: { // Bold stack
        const words = String(c.headline).toUpperCase().split(/\s+/).slice(0, 6), lines = [words.slice(0, 2).join(' '), words.slice(2, 4).join(' ') || name.toUpperCase(), words.slice(4).join(' ') || name.toUpperCase()];
        out.push(L.rect(100, 700, 1300, 330, ink.accent, { rot: -3, name: 'Highlight' }));
        lines.forEach((t, i) => out.push(T(t, 80, 330 + i * 380, 1340, 360, { size: 330, outline: i === 1 ? 0 : undefined, color: i === 1 ? ink.cut : ink.main, ...(i === 2 ? { outline: 10 } : {}), name: `Line ${i + 1}` })));
        out.push(T(`${name.toUpperCase()} — ${year}`, 200, 1500, 1100, 70, { size: 56, font: ctx.f.b, weight: 700, ls: 12, name: 'Footer' }));
        break;
      }
      case 2: { // Retro sunset
        const cx = 750, cy = 900, R = 520, bands = 7, cols = [ink.accent, mix(ink.accent, ink.main, 0.5), ink.main];
        for (let i = 0; i < bands; i++) {
          const y1 = cy - R + (i * R) / bands + (i ? 10 + i * 4 : 0), y2 = cy - R + ((i + 1) * R) / bands;
          if (y2 <= y1) continue;
          out.push(L.poly(cx - R, y1, 2 * R, y2 - y1, sliceOfCircle(cx, cy, R, y1, y2), cols[Math.min(2, Math.floor((i / bands) * 3))], { name: `Sun band ${i + 1}` }));
        }
        out.push(L.poly(200, 640, 1100, 300, [[0, 1], [0.22, 0.25], [0.38, 0.62], [0.55, 0], [0.78, 0.55], [1, 1]], ink.main, { name: 'Mountains' }));
        out.push(T(name, 100, 1000, 1300, 330, { font: S.SCRIPT_FONT, weight: 400, size: 260, color: ink.main, rot: -6, lh: 1.25, name: 'Script name' }));
        out.push(T(String(c.headline).toUpperCase(), 180, 1400, 1140, 110, { size: 80, font: ctx.f.b, weight: 800, ls: 8, name: 'Tagline' }));
        break;
      }
      case 3: // Minimal line
        out.push(...iconLayers(ctx.icon, 640, 560, 220, { main: ink.main, accent: ink.accent, cut: ink.cut }, 'Icon'));
        out.push(L.line(220, 940, 560, 940, ink.main, 6), L.line(940, 940, 1280, 940, ink.main, 6));
        out.push(T(name.toUpperCase(), 200, 990, 1100, 150, { size: 120, ls: 22, font: ctx.f.b, weight: 700, name: 'Name' }));
        out.push(T(short(c.headline, 6), 250, 1170, 1000, 90, { size: 54, font: ctx.f.b, weight: 400, color: ink.accent, name: 'Tagline' }));
        break;
      case 4: { // Varsity
        const num = String(year).slice(2);
        out.push(T(name.toUpperCase(), 100, 260, 1300, 220, { size: 190, font: 'Oswald', weight: 700, ls: 8, name: 'College name' }));
        out.push(T(num, 230, 520, 1060, 780, { size: 700, font: 'Oswald', weight: 700, color: ink.accent, name: 'Number shadow' }));
        out.push(T(num, 200, 490, 1060, 780, { size: 700, font: 'Oswald', weight: 700, color: ink.main, name: 'Number' }));
        out.push(L.rect(250, 1360, 1000, 26, ink.accent, { name: 'Stripe' }), L.rect(250, 1404, 1000, 12, ink.main, { name: 'Stripe' }));
        out.push(T(String(c.audience || 'Athletic dept').toUpperCase(), 250, 1450, 1000, 80, { size: 58, font: ctx.f.b, weight: 700, ls: 10, name: 'Department' }));
        break;
      }
      default: { // Streetwear
        out.push(T(initials(name), 60, 200, 1380, 900, { size: 820, outline: 10, color: ink.main, name: 'Big initials' }));
        out.push(L.rect(150, 760, 1200, 260, ink.main, { rot: -8, name: 'Block' }));
        out.push(T(name.toUpperCase(), 180, 805, 1140, 170, { size: 150, color: ink.cut, rot: -8, ls: 4, name: 'Block text' }));
        out.push(L.text(`ORIGINAL\nDESIGN CO.\n© ${year}`, 160, 1240, 500, 200, { font: ctx.f.b, weight: 800, size: 46, lh: 1.2, color: ink.main, name: 'Label' }));
        let bx = 980;
        for (let i = 0; i < 18; i++) { const bw = 4 + r.int(14); out.push(L.rect(bx, 1250, bw, 170, ink.main, { name: 'Barcode' })); bx += bw + 6 + r.int(8); if (bx > 1340) break; }
        break;
      }
    }
    return out;
  }
  function sliceOfCircle(cx, cy, R, y1, y2) {
    const pts = [], n = 10, x = cx - R, w = 2 * R, h = y2 - y1;
    const half = (y) => Math.sqrt(Math.max(R * R - (cy - y) ** 2, 0));
    for (let i = 0; i <= n; i++) { const y = y1 + (i / n) * h; pts.push([S.round((cx - half(y) - x) / w, 4), S.round((y - y1) / h, 4)]); }
    for (let i = n; i >= 0; i--) { const y = y1 + (i / n) * h; pts.push([S.round((cx + half(y) - x) / w, 4), S.round((y - y1) / h, 4)]); }
    return pts;
  }
  const SHIRT = [[0.3, 0.02], [0.4, 0], [0.5, 0.06], [0.6, 0], [0.7, 0.02], [0.98, 0.16], [0.9, 0.36], [0.79, 0.31], [0.8, 1], [0.2, 1], [0.21, 0.31], [0.1, 0.36], [0.02, 0.16]];
  function shirt(x, y, w, h, color, o = {}) {
    return [
      L.poly(x, y, w, h, SHIRT, color, { name: 'T-shirt', shadow: { blur: 50, y: 24, alpha: 0.22 }, ...o }),
      L.poly(x + w * 0.38, y, w * 0.24, h * 0.07, [[0, 0], [0.12, 0], [0.5, 0.72], [0.88, 0], [1, 0], [0.82, 0.55], [0.5, 1], [0.18, 0.55]], mix(color, '#000000', 0.16), { name: 'Collar' }),
      L.poly(x + w * 0.02, y + h * 0.16, w * 0.19, h * 0.2, [[0, 0], [0.1, 0], [1, 0.82], [0.92, 1]], mix(color, '#000000', 0.06), { name: 'Sleeve hem', opacity: 0.7 }),
      L.poly(x + w * 0.79, y + h * 0.16, w * 0.19, h * 0.2, [[1, 0], [0.9, 0], [0, 0.82], [0.08, 1]], mix(color, '#000000', 0.06), { name: 'Sleeve hem', opacity: 0.7 }),
    ];
  }
  function tshirt(ctx) {
    const { pal } = ctx;
    const lightInk = { main: pal.d, accent: pal.p, cut: '#ffffff' }, darkInk = { main: pal.l, accent: pal.a, cut: pal.d };
    const print = tshirtPrint(ctx, lightInk), printDark = tshirtPrint(ctx, darkInk);
    const pBox = { x: 0, y: 0, w: 1500, h: 1800 };
    const chest = [logoMark(ctx, 0, 0, 400, true)].flat();
    return [
      { key: 'tshirt-print', label: 'Print file (light shirts)', doc: doc(1500, 1800, null, print, 'T-shirt print — light') },
      { key: 'tshirt-print-dark', label: 'Print file (dark shirts)', doc: doc(1500, 1800, null, printDark, 'T-shirt print — dark') },
      { key: 'tshirt-mockup', label: 'Front mockup', doc: doc(1600, 1600, lin(160, pal.l, pal.s), [shirt(200, 180, 1200, 1300, '#fbfbf8'), place(print, pBox, { x: 560, y: 520, w: 480, h: 576 })], 'T-shirt mockup') },
      { key: 'tshirt-dark-mockup', label: 'Dark shirt mockup', doc: doc(1600, 1600, lin(200, mix(pal.d, '#ffffff', 0.2), pal.d), [shirt(200, 180, 1200, 1300, mix(pal.d, '#000000', 0.2)), place(printDark, pBox, { x: 560, y: 520, w: 480, h: 576 })], 'Dark T-shirt mockup') },
      { key: 'tshirt-chest-logo', label: 'Chest logo mockup', doc: doc(1600, 1600, lin(160, pal.s, pal.l), [shirt(200, 180, 1200, 1300, mix(pal.s, '#ffffff', 0.35)), place(chest, { x: 0, y: 0, w: 400, h: 400 }, { x: 900, y: 600, w: 170, h: 170 })], 'Chest logo mockup') },
    ];
  }

  // ---------- PROFILE ----------
  const PROFILE_VARIANTS = ['Clean', 'Bold', 'Gradient'];
  function profile(ctx) {
    const { pal, c, v, f } = ctx, bold = v % 3 === 1, grad = v % 3 === 2;
    const bg = grad ? lin(135, pal.p, pal.a) : bold ? pal.d : pal.l, ink = grad || bold ? '#ffffff' : pal.d;
    const avatar = (cx, cy, rr) => ctx.photos[0]
      ? [L.circle(cx, cy, rr + rr * 0.08, pal.a, { name: 'Avatar ring' }), L.image(ctx.photos[0].src, cx - rr, cy - rr, rr * 2, rr * 2, { shape: 'ellipse', iw: ctx.photos[0].iw, ih: ctx.photos[0].ih, name: 'Avatar photo' })]
      : [L.circle(cx, cy, rr + rr * 0.08, pal.a, { name: 'Avatar ring' }), L.circle(cx, cy, rr, lin(135, pal.p, mix(pal.p, pal.d, 0.4)), { name: 'Avatar' }), L.text(initials(c.brand), cx - rr, cy - rr * 0.42, rr * 2, rr * 0.84, { font: f.h, weight: f.hw, size: Math.round(rr * 0.75), color: '#ffffff', align: 'center', lh: 1.1, name: 'Initials' })];
    const decor = (W, H) => [L.circle(W * 0.92, H * 0.15, H * 0.45, '#ffffff', { opacity: 0.08, name: 'Decor' }), L.circle(W * 0.78, H * 1.05, H * 0.5, pal.a, { opacity: grad ? 0.25 : 0.12, name: 'Decor' })];
    const icons = distinctIcons(ctx, 4);
    return [
      { key: 'profile-avatar', label: 'Profile picture', doc: doc(1080, 1080, bg, [decor(1080, 1080), avatar(540, 540, 380)], 'Profile picture') },
      { key: 'profile-linkedin', label: 'LinkedIn banner', doc: doc(1584, 396, bg, [decor(1584, 396),
        Hd(ctx, c.headline, 560, 90, 900, 140, { color: ink, size: 64 }), Bd(ctx, c.description, 560, 240, 900, 90, { color: ink, size: 26 }),
        ...icons.slice(0, 3).flatMap((n, i) => badgeIcon(ctx, n, 1380 - i * 90, 300, 64, 'circle'))], 'LinkedIn banner') },
      { key: 'profile-youtube', label: 'YouTube banner', doc: doc(2560, 1440, bg, [decor(2560, 1440),
        L.rect(507, 508, 1546, 423, '#ffffff', { opacity: grad || bold ? 0.06 : 0.5, radius: 30, name: 'Safe area' }),
        avatar(720, 720, 150), Hd(ctx, c.brand, 920, 560, 1080, 150, { color: ink, size: 120 }),
        Bd(ctx, c.headline, 920, 720, 1080, 70, { color: ink, size: 44 }), label(ctx, 'New videos every week', 920, 810, 900, { color: grad || bold ? '#ffffff' : pal.p, size: 28 })], 'YouTube banner') },
      { key: 'profile-linkinbio', label: 'Link-in-bio page', doc: doc(1080, 1920, bg, [decor(1080, 1920), avatar(540, 360, 170),
        Hd(ctx, c.brand, 120, 580, 840, 110, { color: ink, size: 80, align: 'center' }), Bd(ctx, c.description, 140, 700, 800, 150, { color: ink, size: 32, align: 'center' }),
        ...ctx.entries.slice(0, 4).concat([{ title: 'Contact — ' + (c.email || 'hello@example.com') }]).slice(0, 5).flatMap((e, i) => {
          const y = 900 + i * 170;
          return [L.rect(140, y, 800, 130, grad || bold ? '#ffffff' : pal.d, { radius: 65, name: 'Link button', shadow: { blur: 30, y: 10, alpha: 0.12 } }),
            ...badgeIcon(ctx, icons[i % icons.length], 170, y + 25, 80, '3d'),
            L.text(e.title, 280, y + 42, 620, 50, { font: f.b, weight: 700, size: 36, color: grad || bold ? pal.d : '#ffffff', name: 'Link label' })];
        })], 'Link-in-bio') },
    ];
  }

  // ---------- ICON PACK ----------
  const ICON_VARIANTS = ['3D glossy', '3D clay', 'Soft tiles', 'Solid tiles', 'Badges', 'Plain glyphs'];
  function icons(ctx) {
    const { pal, c, v } = ctx, style = ['3d', 'clay', 'soft', 'solid', 'circle', 'plain'][v % 6], names = distinctIcons(ctx, 12);
    const sheet = doc(1600, 1120, pal.l, [
      label(ctx, `${c.brand} — icon set`, 80, 60, 1000, { size: 26 }),
      Hd(ctx, `${names.length} editable icons`, 80, 100, 1200, 90, { size: 64 }),
      ...names.flatMap((n, i) => {
        const x = 80 + (i % 6) * 245, y = 250 + Math.floor(i / 6) * 410;
        return [L.rect(x, y, 215, 360, '#ffffff', { radius: 30, name: 'Card', shadow: { blur: 30, y: 12, alpha: 0.07, color: pal.d } }), ...badgeIcon(ctx, n, x + 22, y + 34, 171, style),
          L.text(n.charAt(0).toUpperCase() + n.slice(1), x, y + 262, 215, 40, { font: ctx.f.b, weight: 700, size: 28, color: pal.d, align: 'center', name: 'Icon name' })];
      }),
    ], 'Icon sheet');
    return [{ key: 'icons-sheet', label: 'Icon sheet', doc: sheet },
      ...names.map((n) => ({ key: `icon-${n}`, label: n, folder: 'icons', doc: doc(512, 512, null, badgeIcon(ctx, n, 56, 56, 400, style), n) }))];
  }

  // ---------- LANDING PAGE (layered, Canva-ready) ----------
  const LANDING_VARIANTS = ['Split hero', 'Centered', 'Dark premium'];
  function landing(ctx) {
    const { pal, c, v, f } = ctx, W = 1440, dark = v % 3 === 2, centered = v % 3 === 1;
    const bg = dark ? pal.d : pal.l, ink = dark ? '#ffffff' : pal.d, soft = dark ? mix(pal.d, '#ffffff', 0.08) : '#ffffff', muted = dark ? mix('#ffffff', pal.d, 0.3) : mix(pal.d, '#ffffff', 0.3);
    const L2 = []; let y = 0;
    // nav
    L2.push(...logoMark({ ...ctx, v: 4 }, 80, 26, 48), L.text(c.brand, 144, 36, 400, 34, { font: f.h, weight: f.hw, size: 28, color: ink, name: 'Nav brand' }));
    ['Features', 'About', 'Pricing', 'Contact'].forEach((t, i) => L2.push(L.text(t, 620 + i * 120, 40, 110, 26, { font: f.b, weight: 600, size: 20, color: ink, name: 'Nav link' })));
    L2.push(...button(ctx, 'Get started', 1360, 24, { align: 'right', size: 18, shadow: false }));
    y = 100;
    // hero
    if (centered) {
      L2.push(label(ctx, c.audience, 220, y + 90, 1000, { align: 'center', size: 18 }), Hd(ctx, c.headline, 200, y + 130, 1040, 200, { size: 84, align: 'center', color: ink }),
        Bd(ctx, c.description, 300, y + 350, 840, 90, { align: 'center', size: 24, color: muted }), ...button(ctx, c.cta, 720, y + 470, { align: 'center', size: 22 }),
        ...photoOrArt(ctx, 0, 160, y + 590, 1120, 460, { radius: 32 }));
      y += 1120;
    } else {
      L2.push(label(ctx, c.audience, 80, y + 120, 560, { size: 18 }), Hd(ctx, c.headline, 80, y + 160, 600, 260, { size: 76, color: ink }),
        Bd(ctx, c.description, 80, y + 440, 560, 110, { size: 22, color: muted }), ...button(ctx, c.cta, 80, y + 570, { size: 22 }),
        L.text('★★★★★  Loved by 2,000+ customers', 80, y + 660, 560, 30, { font: f.b, weight: 600, size: 18, color: muted, name: 'Social proof' }),
        ...photoOrArt(ctx, 0, 740, y + 60, 620, 640, { radius: 36 }));
      y += 780;
    }
    // trust strip
    L2.push(L.rect(0, y, W, 120, soft, { name: 'Trust strip' }));
    ['Northwind', 'Lumen', 'Atlas & Co', 'Veridian', 'Kestrel'].forEach((t, i) => L2.push(L.text(t, 100 + i * 260, y + 42, 240, 40, { font: f.h, weight: f.hw, size: 28, color: muted, align: 'center', opacity: 0.8, name: 'Partner' })));
    y += 200;
    // features
    const names = distinctIcons(ctx, 3);
    L2.push(label(ctx, 'Features', 80, y, 600, { size: 18 }), Hd(ctx, 'Everything you need, beautifully done.', 80, y + 40, 900, 80, { size: 52, color: ink }));
    ctx.entries.slice(0, 3).forEach((e, i) => {
      const x = 80 + i * 436;
      L2.push(L.rect(x, y + 170, 410, 300, soft, { radius: 28, name: 'Feature card', shadow: dark ? undefined : { blur: 40, y: 14, alpha: 0.08, color: pal.d } }),
        ...badgeIcon(ctx, names[i], x + 36, y + 206, 76, '3d'),
        L.text(e.title, x + 36, y + 310, 340, 40, { font: f.h, weight: f.hw, size: 28, color: ink, name: 'Feature title' }),
        Bd(ctx, e.detail, x + 36, y + 360, 340, 90, { size: 19, color: muted }));
    });
    y += 560;
    // about
    L2.push(...photoOrArt(ctx, 1, 80, y, 560, 460, { radius: 32, iconName: names[1] }),
      label(ctx, 'About us', 720, y + 30, 600, { size: 18 }), Hd(ctx, `The story behind ${c.brand}.`, 720, y + 70, 640, 130, { size: 48, color: ink }),
      Bd(ctx, `${c.description} Built for ${c.audience || 'people who care about quality'}, every detail is designed to save time and look exceptional.`, 720, y + 210, 620, 140, { size: 20, color: muted }));
    [['10k+', 'Happy customers'], ['4.9/5', 'Average rating'], ['24h', 'Support response']].forEach(([n, t], i) => L2.push(
      L.text(n, 720 + i * 210, y + 370, 200, 54, { font: f.h, weight: f.hw, size: 44, color: pal.p, name: 'Stat' }),
      L.text(t, 720 + i * 210, y + 426, 200, 26, { font: f.b, size: 16, color: muted, name: 'Stat label' })));
    y += 560;
    // testimonial
    L2.push(L.rect(80, y, W - 160, 300, dark ? pal.p : pal.s, { radius: 36, name: 'Testimonial card' }),
      L.text('“', 130, y + 10, 120, 140, { font: f.h, weight: 700, size: 160, color: dark ? '#ffffff' : pal.p, opacity: 0.4, lh: 1, name: 'Quote mark' }),
      Hd(ctx, `${c.brand} completely changed how we work. It feels premium from the very first click.`, 250, y + 60, 1000, 130, { size: 34, color: dark ? '#ffffff' : pal.d, font: f.h }),
      L.text('Alex Morgan — Founder, Northwind', 250, y + 210, 800, 30, { font: f.b, weight: 700, size: 20, color: dark ? '#ffffff' : pal.d, name: 'Testimonial author' }));
    y += 400;
    // pricing
    L2.push(label(ctx, 'Pricing', 80, y, 600, { size: 18, align: 'left' }), Hd(ctx, 'Simple, honest pricing.', 80, y + 40, 900, 70, { size: 48, color: ink }));
    [['Starter', '$19', 'Essentials to get going'], ['Pro', '$49', 'Most popular for growing teams'], ['Studio', '$99', 'Everything, plus priority support']].forEach(([n, p, d], i) => {
      const x = 80 + i * 436, hl = i === 1;
      L2.push(L.rect(x, y + 150, 410, 380, hl ? pal.p : soft, { radius: 28, name: 'Price card', shadow: { blur: 40, y: 14, alpha: hl ? 0.25 : 0.06, color: pal.d } }),
        L.text(n, x + 36, y + 190, 300, 34, { font: f.b, weight: 700, size: 24, color: hl ? '#ffffff' : ink, name: 'Plan' }),
        L.text(p + ' /mo', x + 36, y + 240, 340, 70, { font: f.h, weight: f.hw, size: 56, color: hl ? '#ffffff' : ink, name: 'Price' }),
        L.text(d, x + 36, y + 330, 340, 60, { font: f.b, size: 19, color: hl ? mix('#ffffff', pal.p, 0.2) : muted, lh: 1.4, name: 'Plan detail' }),
        ...button(ctx, 'Choose ' + n, x + 36, y + 430, { fill: hl ? '#ffffff' : pal.p, color: hl ? pal.p : undefined, size: 18, w: 338, shadow: false }));
    });
    y += 620;
    // contact
    L2.push(label(ctx, 'Contact', 80, y, 500, { size: 18 }), Hd(ctx, 'Let’s talk.', 80, y + 40, 520, 80, { size: 56, color: ink }),
      Bd(ctx, 'Questions, custom work or partnerships — send a message and we’ll reply within one business day.', 80, y + 140, 480, 90, { size: 20, color: muted }),
      ...[['mail', c.email || 'hello@example.com'], ['phone', '+1 (555) 010-2030'], ['pin', 'Studio 4, Market Street']].flatMap(([ic, t], i) => [
        ...badgeIcon(ctx, ic, 80, y + 260 + i * 70, 48, 'soft'), L.text(t, 146, y + 270 + i * 70, 420, 30, { font: f.b, weight: 600, size: 20, color: ink, name: 'Contact detail' })]),
      L.rect(680, y, 680, 500, soft, { radius: 28, name: 'Form card', shadow: dark ? undefined : { blur: 40, y: 14, alpha: 0.08, color: pal.d } }),
      ...['Your name', 'Email address'].flatMap((t, i) => [L.rect(720, y + 40 + i * 90, 600, 64, dark ? pal.d : pal.l, { radius: 14, name: 'Input', stroke: dark ? undefined : '#e3e3e3', sw: 2 }),
        L.text(t, 744, y + 60 + i * 90, 400, 26, { font: f.b, size: 19, color: muted, name: 'Placeholder' })]),
      L.rect(720, y + 220, 600, 150, dark ? pal.d : pal.l, { radius: 14, name: 'Message box', stroke: dark ? undefined : '#e3e3e3', sw: 2 }),
      L.text('Message', 744, y + 240, 400, 26, { font: f.b, size: 19, color: muted, name: 'Placeholder' }),
      ...button(ctx, 'Send message', 720, y + 400, { size: 20, w: 600, radius: 14, shadow: false }));
    y += 600;
    // footer
    L2.push(L.rect(0, y, W, 140, dark ? '#000000' : pal.d, { name: 'Footer' }),
      L.text(`© ${new Date().getFullYear()} ${c.brand}. All rights reserved.`, 80, y + 56, 800, 30, { font: f.b, size: 18, color: '#ffffff', opacity: 0.8, name: 'Copyright' }),
      L.text('Privacy · Terms · Instagram · LinkedIn', 860, y + 56, 500, 30, { font: f.b, size: 18, color: '#ffffff', opacity: 0.8, align: 'right', name: 'Footer links' }));
    y += 140;
    return [{ key: 'landing-page', label: 'Landing page layout', doc: doc(W, y, bg, L2, 'Landing page') },
      { key: 'landing-mobile-hero', label: 'Mobile hero', doc: mobileHero(ctx, dark, ink, muted, bg) }];
  }
  function mobileHero(ctx, dark, ink, muted, bg) {
    const { c } = ctx;
    return doc(390, 844, bg, [
      L.text(c.brand, 24, 24, 300, 30, { font: ctx.f.h, weight: ctx.f.hw, size: 22, color: ink, name: 'Brand' }),
      label(ctx, c.audience, 24, 110, 340, { size: 13, ls: 2 }), Hd(ctx, c.headline, 24, 140, 342, 190, { size: 44, color: ink }),
      Bd(ctx, c.description, 24, 340, 342, 110, { size: 16, color: muted }), ...button(ctx, c.cta, 24, 470, { size: 16, w: 342 }),
      ...photoOrArt(ctx, 0, 24, 560, 342, 250, { radius: 24 }),
    ], 'Mobile hero');
  }

  // ---------- INVITATION ----------
  const INVITE_VARIANTS = ['Botanical', 'Geometric frame', 'Modern minimal'];
  function invitation(ctx) {
    const { pal, c, v, f } = ctx;
    const make = (W, H) => {
      const m = W * 0.08, out = [];
      if (v % 3 === 0) {
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 0.9, R = W * 0.36, s = W * 0.12;
          out.push(L.ellipse(W * 0.05 + Math.cos(a) * R * 0.6, H * 0.02 + Math.sin(a) * R * 0.4, s, s * 0.45, i % 2 ? pal.p : mix(pal.p, '#ffffff', 0.4), { rot: (a * 180) / Math.PI + 30, name: 'Leaf' }));
          out.push(L.ellipse(W * 0.95 - Math.cos(a) * R * 0.6 - s, H * 0.98 - Math.sin(a) * R * 0.4 - s * 0.45, s, s * 0.45, i % 2 ? pal.p : mix(pal.p, '#ffffff', 0.4), { rot: (a * 180) / Math.PI + 210, name: 'Leaf' }));
        }
        out.push(L.circle(W * 0.18, H * 0.12, W * 0.03, pal.a, { name: 'Berry' }), L.circle(W * 0.82, H * 0.88, W * 0.03, pal.a, { name: 'Berry' }));
      } else if (v % 3 === 1) {
        out.push(L.rect(m * 0.6, m * 0.6, W - m * 1.2, H - m * 1.2, null, { stroke: pal.p, sw: 6, name: 'Frame' }), L.rect(m, m, W - 2 * m, H - 2 * m, null, { stroke: pal.a, sw: 2, name: 'Inner frame' }));
        out.push(L.poly(W / 2 - 40, m * 0.6 - 40, 80, 80, [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]], pal.p, { name: 'Diamond' }), L.poly(W / 2 - 40, H - m * 0.6 - 40, 80, 80, [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]], pal.p, { name: 'Diamond' }));
      } else out.push(L.circle(W / 2, H * 0.2, W * 0.22, pal.s, { name: 'Sun' }), L.rect(W * 0.3, H * 0.9, W * 0.4, 6, pal.p, { name: 'Rule' }));
      out.push(label(ctx, 'You are invited', m, H * 0.22, W - 2 * m, { align: 'center', size: Math.round(W * 0.022), ls: 8 }),
        L.text(c.brand, m, H * 0.27, W - 2 * m, H * 0.13, { font: S.SCRIPT_FONT, size: Math.round(W * 0.1), color: pal.p, align: 'center', lh: 1.3, name: 'Host' }),
        Hd(ctx, c.headline, m * 1.4, H * 0.41, W - 2.8 * m, H * 0.16, { align: 'center', size: Math.round(W * 0.07), color: pal.d }),
        Bd(ctx, c.description, m * 1.6, H * 0.58, W - 3.2 * m, H * 0.1, { align: 'center', size: Math.round(W * 0.026) }),
        L.text(ctx.entries.slice(0, 3).map((e) => e.title).join('  ·  '), m, H * 0.7, W - 2 * m, H * 0.05, { font: f.b, weight: 700, size: Math.round(W * 0.024), color: pal.d, align: 'center', name: 'Details' }),
        L.text(`RSVP — ${c.email || 'hello@example.com'}`, m, H * 0.78, W - 2 * m, H * 0.04, { font: f.b, size: Math.round(W * 0.022), color: pal.p, align: 'center', ls: 2, name: 'RSVP' }));
      return doc(W, H, pal.l, out, 'Invitation');
    };
    return [{ key: 'invite-card', label: 'Invitation card', doc: make(1080, 1350) }, { key: 'invite-story', label: 'Story invite', doc: make(1080, 1920) }];
  }

  // ---------- POSTER (Canva visual template) ----------
  const POSTER_VARIANTS = ['Swiss grid', 'Big circle', 'Editorial'];
  function poster(ctx) {
    const { pal, c, v } = ctx;
    const make = (W, H) => {
      const m = W * 0.07;
      if (v % 3 === 0) return doc(W, H, pal.l, [
        ...[0, 1, 2, 3].map((i) => L.line(m + (i * (W - 2 * m)) / 3, m, m + (i * (W - 2 * m)) / 3, H - m, mix(pal.d, '#ffffff', 0.85), 2, { name: 'Grid line' })),
        L.rect(m, H * 0.12, (W - 2 * m) * 0.66, H * 0.42, pal.p, { name: 'Block' }), L.circle(W - m - W * 0.16, H * 0.3, W * 0.16, pal.a, { name: 'Circle' }),
        Hd(ctx, c.headline, m, H * 0.58, W - 2 * m, H * 0.22, { size: Math.round(W * 0.1), color: pal.d }),
        Bd(ctx, c.description, m, H * 0.82, (W - 2 * m) * 0.66, H * 0.1, { size: Math.round(W * 0.024) }),
        L.text(c.brand.toUpperCase(), m, m * 0.5, W - 2 * m, 40, { font: ctx.f.b, weight: 800, size: Math.round(W * 0.022), ls: 6, color: pal.d, name: 'Brand' }),
      ], 'Poster');
      if (v % 3 === 1) return doc(W, H, pal.d, [
        L.circle(W / 2, H * 0.38, W * 0.36, lin(135, pal.a, pal.p), { name: 'Big circle', shadow: { blur: 80, y: 30, alpha: 0.4 } }),
        ...iconLayers(ctx.icon, W / 2 - W * 0.12, H * 0.38 - W * 0.12, W * 0.24, { main: '#ffffff', accent: pal.d, cut: pal.p }, 'Icon'),
        Hd(ctx, c.headline, m, H * 0.7, W - 2 * m, H * 0.16, { size: Math.round(W * 0.08), color: '#ffffff', align: 'center' }),
        L.text(c.cta.toUpperCase(), m, H * 0.88, W - 2 * m, 40, { font: ctx.f.b, weight: 700, size: Math.round(W * 0.024), ls: 6, color: pal.a, align: 'center', name: 'CTA' }),
      ], 'Poster');
      return doc(W, H, pal.s, [
        ...photoOrArt(ctx, 0, m, m, W - 2 * m, H * 0.52, { radius: 0 }),
        label(ctx, c.audience, m, H * 0.6, W - 2 * m, { size: Math.round(W * 0.02) }),
        Hd(ctx, c.headline, m, H * 0.64, W - 2 * m, H * 0.2, { size: Math.round(W * 0.09), color: pal.d }),
        L.line(m, H * 0.87, W - m, H * 0.87, pal.d, 2, { name: 'Rule' }),
        L.text(c.brand, m, H * 0.89, W / 2, 40, { font: ctx.f.h, weight: ctx.f.hw, size: Math.round(W * 0.03), color: pal.d, name: 'Brand' }),
        L.text(c.cta + ' →', W / 2, H * 0.89, W / 2 - m, 40, { font: ctx.f.b, weight: 700, size: Math.round(W * 0.024), color: pal.p, align: 'right', name: 'CTA' }),
      ], 'Poster');
    };
    return [{ key: 'poster-portrait', label: 'Poster', doc: make(1080, 1350) }, { key: 'poster-square', label: 'Square post', doc: make(1080, 1080) }];
  }

  // ---------- MOCKUP ----------
  const MOCKUP_VARIANTS = ['Framed poster', 'Phone screen'];
  function mockup(ctx) {
    const { pal } = ctx, post = socialLayout({ ...ctx, v: ctx.v % 6 }, 1080, 1350, 'post');
    const frame = doc(1600, 1200, lin(180, mix(pal.l, '#ffffff', 0.4), pal.s), [
      L.rect(0, 940, 1600, 260, mix(pal.s, pal.d, 0.12), { name: 'Shelf' }),
      L.rect(560, 120, 480, 600, '#1d1d1f', { name: 'Frame', shadow: { blur: 60, y: 30, alpha: 0.35 } }), L.rect(584, 144, 432, 552, '#ffffff', { name: 'Mat' }),
      place([L.rect(0, 0, 1080, 1350, post.bg || '#fff', { name: 'Poster background' }), ...post.layers], { x: 0, y: 0, w: 1080, h: 1350 }, { x: 608, y: 168, w: 384, h: 504 }),
      L.poly(1180, 700, 200, 260, [[0.3, 0], [0.7, 0], [0.9, 1], [0.1, 1]], mix(pal.p, '#ffffff', 0.2), { name: 'Vase' }), L.circle(1280, 640, 90, mix(pal.p, pal.d, 0.2), { name: 'Plant' }),
    ], 'Framed poster mockup');
    const phone = doc(1200, 1200, lin(135, pal.p, pal.a), [
      L.rect(395, 110, 410, 840, '#111111', { radius: 64, name: 'Phone', shadow: { blur: 70, y: 40, alpha: 0.4 } }),
      L.rect(413, 128, 374, 804, post.bg && typeof post.bg === 'string' ? post.bg : '#ffffff', { radius: 50, name: 'Screen' }),
      place(post.layers, { x: 0, y: 0, w: 1080, h: 1350 }, { x: 413, y: 280, w: 374, h: 468 }),
      L.rect(540, 140, 120, 26, '#111111', { radius: 13, name: 'Notch' }),
    ], 'Phone mockup');
    const list = [{ key: 'mockup-frame', label: 'Framed poster', doc: frame }, { key: 'mockup-phone', label: 'Phone screen', doc: phone }];
    return ctx.v % 2 ? list.reverse() : list;
  }

  // ---------- registry ----------
  const SOCIAL_VARIANTS = ['Editorial split', 'Bold type', 'Photo card', 'Quote', 'Promo badge', 'Feature list'];
  const SOCIAL_PACKS={instagram:['post','story','portrait'],linkedin:['post','banner'],facebook:['post','story','banner']};
  const social = (ctx) => {
    const platform=ctx.c.socialPlatform;
    const out=SOCIAL_SIZES.filter(([key])=>!Object.hasOwn(SOCIAL_PACKS,platform)||SOCIAL_PACKS[platform].includes(key)).map(([k,lbl,W,H])=>({key:'social-'+k,label:lbl,doc:socialLayout(ctx,W,H,lbl)}));
    if(platform==='instagram'||platform==='linkedin'){
      const entries=ctx.c.entries||[], portrait=platform==='instagram', mark=portrait?'Carousel':'Document',
        W=1080,H=portrait?1350:1080;
      for(let n=0;n<3;n++){
        const extra=entries[n-1];
        const c={...ctx.c, headline:n===0?ctx.c.headline:extra?.title||['','The details','Next steps'][n], description:n===0?ctx.c.description:extra?.detail||ctx.c.description};
        const label=mark+' page '+(n+1);
        const pageCtx={...ctx,c,v:(Number(ctx.v)+n+1)%6};
        let rendered=socialLayout(pageCtx,W,H,label);
        const title=String(c.headline||'').trim();
        const text=rendered.layers.filter(l=>l.type==='text').map(l=>String(l.text||'').toLowerCase());
        const body=String(c.description||'').trim().toLowerCase();
        if((title&&!text.includes(title.toLowerCase()))||(body&&!text.includes(body))){
          // Story/carousel pages must carry source headings even in body-first visual styles.
          rendered=socialLayout({...pageCtx,v:0,c:{...c,aiSocialPlan:null}},W,H,label);
        }
        out.push({key:'social-'+platform+'-page-'+(n+1),label,doc:rendered});
      }
    }
    return out;
  };
  const T = {
    social: { variants: SOCIAL_VARIANTS, build: social },
    canva: { variants: POSTER_VARIANTS, build: poster },
    logo: { variants: LOGO_VARIANTS, build: logo },
    tshirt: { variants: TSHIRT_VARIANTS, build: tshirt },
    profile: { variants: PROFILE_VARIANTS, build: profile },
    icons: { variants: ICON_VARIANTS, build: icons },
    landing: { variants: LANDING_VARIANTS, build: landing },
    business: { variants: LANDING_VARIANTS, build: landing, extra: true },
    portfolio: { variants: LANDING_VARIANTS, build: landing, extra: true },
    invitation: { variants: INVITE_VARIANTS, build: invitation },
    mockup: { variants: MOCKUP_VARIANTS, build: mockup },
  };
  function designs(c) {
    const t = T[c.category];
    if (!t) return [];
    const ctx = context(c, c.category);
    return t.build(ctx).map((d) => ({ ...d, doc: { ...d.doc, name: d.doc.name || d.label } }));
  }
  const variants = (category) => T[category]?.variants || null;
  S.templates = T;
  S.designs = designs;
  S.variants = variants;
  S.layoutOnly = (category) => !!T[category] && !T[category].extra;
})(typeof window !== 'undefined' ? window : globalThis);
