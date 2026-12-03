/* Signaldesk Studio — layered printable planners (weekly, daily, habit tracker, monthly).
 * Letter size at 150 px/in in the editor; PNG export doubles it to 2550×3300 (300 DPI).
 */
(function (root) {
  'use strict';
  const S = root.Studio;
  const { L, lin, mix } = S;
  const W = 1275, H = 1650, M = 80;
  const VARIANTS = ['Weekly planner', 'Daily planner', 'Habit tracker', 'Monthly calendar'];
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  function header(ctx, title, sub) {
    const { pal, f, c } = ctx;
    return [
      L.rect(0, 0, W, 210, lin(120, pal.s, mix(pal.s, pal.l, 0.6)), { name: 'Header band' }),
      L.circle(W - 150, 40, 140, pal.p, { opacity: 0.18, name: 'Decor' }),
      L.text(String(title).toUpperCase(), M, 62, W - 2 * M, 70, { font: f.h, weight: f.hw, size: 58, color: pal.d, ls: 6, name: 'Planner title' }),
      L.text(sub, M, 140, 700, 34, { font: f.b, size: 24, color: mix(pal.d, '#ffffff', 0.3), name: 'Subtitle' }),
      L.text(c.brand || '', W - M - 420, 146, 420, 30, { font: f.b, weight: 700, size: 20, color: pal.p, align: 'right', ls: 3, name: 'Brand' }),
    ];
  }
  const lines = (x, y, w, n, gap, color) => Array.from({ length: n }, (_, i) => L.line(x, y + i * gap, x + w, y + i * gap, color, 1.5, { name: 'Writing line' }));
  const box = (x, y, w, h, ctx, label) => [
    L.rect(x, y, w, h, '#ffffff', { radius: 18, stroke: mix(ctx.pal.d, '#ffffff', 0.82), sw: 2, name: label + ' box' }),
    L.text(label.toUpperCase(), x + 22, y + 18, w - 44, 26, { font: ctx.f.b, weight: 700, size: 18, color: ctx.pal.p, ls: 3, name: label + ' label' }),
  ];
  const check = (x, y, s, ctx) => L.rect(x, y, s, s, null, { radius: 5, stroke: ctx.pal.p, sw: 2.5, name: 'Checkbox' });

  function weekly(ctx) {
    const out = [header(ctx, 'Weekly planner', 'Week of ________________')], cw = (W - 2 * M - 30) / 2, ch = 300, line = mix(ctx.pal.d, '#ffffff', 0.85);
    DAYS.forEach((d, i) => {
      const x = M + (i % 2) * (cw + 30), y = 250 + Math.floor(i / 2) * (ch + 26);
      out.push(...box(x, y, cw, ch, ctx, d), ...lines(x + 22, y + 90, cw - 44, 5, 44, line));
    });
    const x = M + cw + 30, y = 250 + 3 * (ch + 26);
    out.push(...box(x, y, cw, ch, ctx, 'Priorities'));
    for (let i = 0; i < 5; i++) out.push(check(x + 24, y + 78 + i * 42, 24, ctx), L.line(x + 64, y + 102 + i * 42, x + cw - 24, y + 102 + i * 42, line, 1.5));
    return out.flat();
  }
  function daily(ctx) {
    const out = [header(ctx, 'Daily planner', 'Date ____ / ____ / ________')], line = mix(ctx.pal.d, '#ffffff', 0.85), colW = (W - 2 * M - 30) * 0.56;
    out.push(...box(M, 250, colW, 1320, ctx, 'Schedule'));
    for (let h = 0; h < 16; h++) {
      const y = 320 + h * 78;
      out.push(L.text(`${((h + 5) % 12) + 1}${h + 6 < 12 ? 'am' : 'pm'}`, M + 22, y - 4, 80, 26, { font: ctx.f.b, weight: 700, size: 18, color: mix(ctx.pal.d, '#ffffff', 0.35), name: 'Hour' }), L.line(M + 100, y + 18, M + colW - 22, y + 18, line, 1.5));
    }
    const x = M + colW + 30, w = W - M - x;
    out.push(...box(x, 250, w, 320, ctx, 'Top 3 priorities'));
    for (let i = 0; i < 3; i++) out.push(L.text(`${i + 1}`, x + 24, 318 + i * 80, 30, 40, { font: ctx.f.h, weight: ctx.f.hw, size: 34, color: ctx.pal.p, name: 'Number' }), L.line(x + 70, 352 + i * 80, x + w - 24, 352 + i * 80, line, 1.5));
    out.push(...box(x, 600, w, 460, ctx, 'To do'));
    for (let i = 0; i < 8; i++) out.push(check(x + 24, 668 + i * 46, 24, ctx), L.line(x + 64, 692 + i * 46, x + w - 24, 692 + i * 46, line, 1.5));
    out.push(...box(x, 1090, w, 170, ctx, 'Water'));
    for (let i = 0; i < 8; i++) out.push(L.ellipse(x + 26 + i * ((w - 52) / 8), 1160, 34, 50, null, { stroke: ctx.pal.p, sw: 2.5, name: 'Glass' }));
    out.push(...box(x, 1290, w, 280, ctx, 'Notes'), ...lines(x + 22, 1370, w - 44, 4, 48, line));
    return out.flat();
  }
  function habits(ctx) {
    const out = [header(ctx, 'Habit tracker', 'Month ________________')], names = ['Drink water', 'Move 30 min', 'Read', 'Sleep 8h', 'No sugar', 'Journal', 'Meditate', 'Learn'];
    const gx = M + 260, gw = W - M - gx, cell = gw / 31;
    for (let d = 0; d < 31; d++) out.push(L.text(String(d + 1), gx + d * cell, 260, cell, 22, { font: ctx.f.b, weight: 700, size: 13, color: mix(ctx.pal.d, '#ffffff', 0.4), align: 'center', name: 'Day' }));
    names.forEach((n, r) => {
      const y = 310 + r * 150;
      out.push(L.rect(M, y - 14, W - 2 * M, 120, r % 2 ? '#ffffff' : mix(ctx.pal.s, '#ffffff', 0.6), { radius: 16, name: 'Row' }),
        L.text(n, M + 20, y + 28, 230, 34, { font: ctx.f.b, weight: 700, size: 24, color: ctx.pal.d, name: 'Habit name' }));
      for (let d = 0; d < 31; d++) out.push(L.circle(gx + d * cell + cell / 2, y + 46, cell * 0.36, null, { stroke: ctx.pal.p, sw: 1.8, name: 'Habit dot' }));
    });
    return out.flat();
  }
  function monthly(ctx) {
    const out = [header(ctx, 'Monthly calendar', 'Month ________________   Year ________')], cw = (W - 2 * M) / 7, ch = 230, line = mix(ctx.pal.d, '#ffffff', 0.82);
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach((d, i) => out.push(L.rect(M + i * cw, 250, cw - 6, 56, i > 4 ? ctx.pal.a : ctx.pal.p, { radius: 12, name: 'Weekday' }),
      L.text(d.toUpperCase(), M + i * cw, 265, cw - 6, 28, { font: ctx.f.b, weight: 700, size: 20, color: '#ffffff', align: 'center', ls: 2, name: 'Weekday label' })));
    for (let r = 0; r < 5; r++) for (let i = 0; i < 7; i++) out.push(L.rect(M + i * cw, 320 + r * (ch + 8), cw - 6, ch, '#ffffff', { radius: 12, stroke: line, sw: 2, name: 'Day cell' }));
    out.push(...box(M, 320 + 5 * (ch + 8), W - 2 * M, H - (320 + 5 * (ch + 8)) - 40, ctx, 'Notes & goals'));
    return out.flat();
  }
  function planner(ctx) {
    const build = [weekly, daily, habits, monthly][ctx.v % 4];
    const page = { w: W, h: H, bg: ctx.pal.l, name: VARIANTS[ctx.v % 4], layers: build(ctx) };
    return [{ key: 'planner-page', label: VARIANTS[ctx.v % 4] + ' (Letter)', doc: page },
      { key: 'planner-a4', label: VARIANTS[ctx.v % 4] + ' (A4)', doc: { ...page, w: 1240, h: 1754, layers: S.place(page.layers, { x: 0, y: 0, w: W, h: H }, { x: 0, y: 20, w: 1240, h: 1714 }), name: page.name + ' A4' } }];
  }
  S.templates.planner = { variants: VARIANTS, build: planner };
})(typeof window !== 'undefined' ? window : globalThis);
