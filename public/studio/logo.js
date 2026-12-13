/* Signaldesk Studio — input-driven vector logo engine.
 *
 * A logo is described by a small, serialisable spec (input, type, construction,
 * frame, style, typography, palette, edges, overrides). build(spec) turns it into
 * an ordinary layered doc whose layers carry stable `key`s, so:
 *  - the native editor can edit every text, path, frame, icon and accent;
 *  - manual edits are stored per key (spec.overrides) and survive regeneration;
 *  - changing the letters or base shape recomputes the dependent geometry.
 */
(function (root) {
  'use strict';
  const S = root.Studio;
  const { L, mix, readableOn, contrast } = S;
  const SIZE = 600;

  // ---------- input rules ----------
  // Explicit letters/initials are used exactly as typed. Otherwise: one word → first
  // letter, two words → first letter of each, more words → first letters of up to three.
  function deriveLetters(name, override) {
    const o = String(override || '').trim();
    if (o) return o;
    const n = String(name || '').trim();
    if (!n) return 'S';
    if (!/\s/.test(n) && n.length <= 3) return n;
    const words = n.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
    const first = (w) => Array.from(w).find((ch) => /[\p{L}\p{N}]/u.test(ch)) || '';
    if (words.length === 1) return first(words[0]);
    return words.slice(0, 3).map(first).join('');
  }
  const letterCount = (s) => Array.from(String(s || '').replace(/\s+/g, '')).length;

  // ---------- palettes: letter (on symbol), ink (on background), symbol, accent, background ----------
  const PALETTES = [
    { name: 'Clay', letter: '#fff0d6', ink: '#7a2b17', symbol: '#a63d22', accent: '#e2a76f', background: '#f7f2e8' },
    { name: 'Forest', letter: '#f7f2e8', ink: '#113e35', symbol: '#113e35', accent: '#c88758', background: '#f7f2e8' },
    { name: 'Plum', letter: '#ece2ff', ink: '#3b2659', symbol: '#533877', accent: '#c9a6ff', background: '#faf7ff' },
    { name: 'Cobalt', letter: '#fcfaf3', ink: '#163f7a', symbol: '#2055a2', accent: '#f2b544', background: '#f4f7fc' },
    { name: 'Terracotta', letter: '#f8eee2', ink: '#5a2414', symbol: '#b5532f', accent: '#2f5d50', background: '#f7f1e8' },
    { name: 'Sage', letter: '#f5f2ea', ink: '#33463a', symbol: '#5f7a61', accent: '#c9a227', background: '#f3f1ea' },
    { name: 'Charcoal & Gold', letter: '#f4efe3', ink: '#24262b', symbol: '#24262b', accent: '#c9a227', background: '#f4f1ea' },
    { name: 'Ocean', letter: '#ffffff', ink: '#0b3a4d', symbol: '#147ca0', accent: '#ffb347', background: '#eef8fb' },
    { name: 'Blush', letter: '#fff4f5', ink: '#5b2433', symbol: '#c8687c', accent: '#8c2f39', background: '#fdf3f4' },
    { name: 'Electric', letter: '#ffffff', ink: '#1f2bb8', symbol: '#3a5bff', accent: '#c9f24b', background: '#f3f5ff' },
    { name: 'Sand & Ink', letter: '#1f2a44', ink: '#1f2a44', symbol: '#e2cfa9', accent: '#b5532f', background: '#fbf7ef' },
    { name: 'Monochrome', letter: '#ffffff', ink: '#111111', symbol: '#111111', accent: '#111111', background: '#ffffff' },
    { name: 'Light · Ink & Ivory', letter: '#fffdf6', ink: '#1c302d', symbol: '#24524b', accent: '#a15a33', background: '#fffaf0' },
    { name: 'Dark · Navy & Brass', letter: '#151d2d', ink: '#fff1d4', symbol: '#e2b779', accent: '#d8c1ff', background: '#151d2d' },
    { name: 'Soft · Ink & Lilac', letter: '#fff9ff', ink: '#392850', symbol: '#614675', accent: '#8b4e60', background: '#fff4fc' },
  ];
  function validCustomPalette(v) {
    return v&&['ink','accent','background'].every(k=>typeof v[k]==='string'&&/^#[0-9a-f]{6}$/i.test(v[k]))
      && contrast(v.ink,v.background)>=4.5;
  }
  function palette(spec) {
    let base = PALETTES[S.clamp(+spec.palette || 0, 0, PALETTES.length - 1)];
    const custom=spec.customPalette, c=spec.colors||{};
    if(validCustomPalette(custom)){
      const symbol=contrast(custom.accent,custom.background)>=3?custom.accent:custom.ink;
      base={name:'Custom palette',ink:custom.ink,accent:custom.accent,background:custom.background,symbol,letter:contrast('#ffffff',symbol)>=contrast('#111111',symbol)?'#ffffff':'#111111'};
    }
    const pick=(k)=>(S.isHex(c[k])?c[k]:base[k]);
    return { name:base.name,letter:pick('letter'),ink:S.isHex(c.letter)?c.letter:base.ink,symbol:pick('symbol'),accent:pick('accent'),background:pick('background') };
  }

  // ---------- typography & styles ----------
  const STYLES = {
    Minimal: { sans: ['Montserrat', 500], serif: ['Cormorant Garamond', 700], mono: ['Space Mono', 400], weightK: 0.55, ls: 0.06, frameStroke: 6 },
    Bold: { sans: ['Archivo Black', 400], serif: ['Abril Fatface', 400], mono: ['Space Mono', 700], weightK: 1.25, ls: -0.01, frameStroke: 16 },
    Editorial: { sans: ['DM Sans', 700], serif: ['Playfair Display', 700], mono: ['Space Mono', 700], weightK: 0.85, ls: 0.01, frameStroke: 9 },
    Geometric: { sans: ['Space Grotesk', 700], serif: ['DM Serif Display', 400], mono: ['Space Mono', 700], weightK: 0.95, ls: 0.02, frameStroke: 10 },
    Vintage: { sans: ['Oswald', 700], serif: ['Abril Fatface', 400], mono: ['Space Mono', 700], weightK: 1.05, ls: 0.04, frameStroke: 12 },
    Premium: { sans: ['Montserrat', 600], serif: ['Cormorant Garamond', 700], mono: ['Space Mono', 400], weightK: 0.7, ls: 0.12, frameStroke: 5 },
  };
  const STYLE_NAMES = Object.keys(STYLES);
  function typeface(spec) {
    const st = STYLES[spec.style] || STYLES.Editorial, fam = st[spec.typography] || st.sans;
    return { font: spec.font || fam[0], weight: spec.font ? (spec.weight || fam[1]) : fam[1], st };
  }

  // ---------- frames: the 15 supplied references (240×240 source box) + basic shapes ----------
  // kind: filled = letters sit on the symbol colour; open = letters sit on the background
  const FRAMES = {
    shield: { name: 'Shield', d: 'M120 12 217 48v78c0 49-43 83-97 103-54-20-97-54-97-103V48z', kind: 'filled', text: [120, 145, 105], use: ['enclosed', 'negative', 'emblem'] },
    'folded-ribbon': { name: 'Folded ribbon', d: 'M28 54 67 20h143l-37 34zM159 193l51-35v51h-51z', kind: 'open', text: [120, 159, 110], use: ['integrated'] },
    'negative-space': { name: 'Negative space (rounded square)', d: 'M55 19H185Q221 19 221 55V185Q221 221 185 221H55Q19 221 19 185V55Q19 19 55 19Z', kind: 'filled', text: [120, 157, 120], use: ['negative', 'enclosed'] },
    'interwoven-initials': { name: 'Interwoven initials', d: 'M33 170 70 206h123l20-26M29 61l27-29h125', kind: 'stroke', text: [120, 158, 107], use: ['integrated'] },
    'modular-blocks': { name: 'Modular blocks', d: 'M20 183h56v38H20zM92 194h56v27H92zM164 166h56v55h-56z', kind: 'open', text: [120, 147, 110], use: ['modular', 'enclosed'] },
    compass: { name: 'Compass', d: 'm184 28 9 22 23 9-23 9-9 22-9-22-22-9 22-9z', kind: 'open', text: [101, 177, 133], use: ['letter-icon'] },
    ring: { name: 'Ring', d: 'M120 26A94 94 0 1 1 119.99 26Z', kind: 'stroke', text: [120, 156, 105], use: ['enclosed', 'emblem'] },
    'offset-frame': { name: 'Offset frame', d: 'M60 27h151v137M30 77v134h149', kind: 'stroke', text: [120, 161, 110], use: ['enclosed'] },
    arch: { name: 'Arch', d: 'M24 215V112a96 96 0 0 1 192 0v103H24z', kind: 'filled', text: [120, 169, 109], use: ['enclosed', 'negative'] },
    keystone: { name: 'Keystone', d: 'M35 45H205L174 211H66Z', kind: 'filled', text: [120, 157, 105], use: ['enclosed', 'negative'] },
    'split-diamond': { name: 'Split diamond', d: 'M120 12L222 114 194 126 120 52 46 126 18 114ZM25 143L120 229 215 143 188 138 120 193 52 138Z', kind: 'open', text: [120, 157, 105], use: ['enclosed'] },
    orbit: { name: 'Orbit', d: 'M15 143C24 58 177 12 224 64L216 78C166 31 39 80 28 149Z M225 97C215 186 65 229 17 177L26 163C75 212 201 159 213 91Z', kind: 'open', text: [120, 157, 105], use: ['enclosed', 'letter-icon'] },
    'pill-badge': { name: 'Pill badge', d: 'M18 63Q18 31 51 31H189Q222 31 222 64V176Q222 209 189 209H51Q18 209 18 176Z', kind: 'filled', text: [120, 157, 105], use: ['enclosed', 'negative'] },
    'corner-bracket': { name: 'Corner bracket', d: 'M17 96V23H94V37H31V96ZM223 147V219H147V205H209V147Z', kind: 'open', text: [120, 157, 105], use: ['enclosed'] },
    sundial: { name: 'Sundial', d: 'M120 17L144 61H96Z M27 183H213L194 210H46Z', kind: 'open', text: [120, 157, 105], use: ['enclosed'] },
    circle: { name: 'Circle', d: 'M120 16A104 104 0 1 1 119.99 16Z', kind: 'filled', text: [120, 157, 110], use: ['enclosed', 'negative', 'emblem'] },
    hexagon: { name: 'Hexagon', d: 'M120 12 213 66V174L120 228 27 174V66Z', kind: 'filled', text: [120, 157, 108], use: ['enclosed', 'negative'] },
  };
  const REFERENCE_FRAMES = ['shield', 'folded-ribbon', 'negative-space', 'interwoven-initials', 'modular-blocks', 'compass', 'ring', 'offset-frame', 'arch', 'keystone', 'split-diamond', 'orbit', 'pill-badge', 'corner-bracket', 'sundial'];

  // ---------- constructions & logo types ----------
  const TYPES = { lettermark: 'Lettermark', monogram: 'Monogram', wordmark: 'Wordmark', symbol: 'Pictorial', combination: 'Combination Mark', emblem: 'Emblem', abstract: 'Abstract', mascot: 'Mascot' };
  const CONSTRUCTIONS = { enclosed: 'Enclosed', integrated: 'Integrated', negative: 'Negative Space', custom: 'Custom Letterform', interlock: 'Interlocking Monogram', 'letter-icon': 'Letter + Icon', modular: 'Modular' };
  const INTEGRATED = { folded: 'Folded paper', interwoven: 'Interwoven', bars: 'Architectural bars' };
  const WORDMARK = { clean: 'Clean tracked', accent: 'Accent detail', split: 'Two-tone', underline: 'Underline swash', 'double-rule': 'Editorial rules', 'end-mark': 'End punctuation' };
  const INTERLOCK_FORMS=[
    {name:'Balanced overlap',spacing:.73,rise:.11,first:1},
    {name:'High step',spacing:.71,rise:.33,first:1},
    {name:'Tall lead initial',spacing:.66,rise:.14,first:1.26},
    {name:'Reverse step',spacing:.72,rise:-.29,first:1},
    {name:'Close vertical pair',spacing:.49,rise:.38,first:.93},
    {name:'Open bridge',spacing:.83,rise:.06,first:.89},
  ];
  const SYMBOLS = { folded: 'Folded paper', arch: 'Architectural arch', icon: 'Industry icon', abstract: 'Abstract geometric' };

  const supported = (letters, set) => Array.from(letters.replace(/\s+/g, '')).every((ch) => set[ch.toUpperCase()]);
  function constructionsFor(spec) {
    const letters = deriveLetters(spec.name, spec.letters), n = letterCount(letters), out = [];
    if (['wordmark', 'symbol', 'emblem', 'abstract', 'mascot'].includes(spec.type)) return out;
    if (n <= 3) out.push('enclosed', 'integrated', 'negative');
    if (n <= 3 && supported(letters, STROKE)) out.push('custom');
    if (n >= 2 && n <= 3) out.push('interlock');
    if (n <= 3) out.push('letter-icon');
    if (n <= 3 && supported(letters, BITMAP)) out.push('modular');
    if (spec.type === 'monogram') return out.filter((c) => c !== 'letter-icon' && (n >= 2 || c !== 'interlock'));
    return out;
  }
  const typesFor = (spec) => Object.keys(TYPES).filter((t) => t !== 'monogram' || letterCount(deriveLetters(spec.name, spec.letters)) >= 2);
  function framesFor(construction) {
    if (construction === 'integrated') return Object.keys(INTEGRATED);
    if (construction === 'custom' || construction === 'interlock') return ['none', 'ring', 'circle', 'pill-badge', 'corner-bracket'];
    if (construction === 'modular') return ['none', 'modular-blocks', 'corner-bracket'];
    return Object.keys(FRAMES).filter((k) => FRAMES[k].use.includes(construction));
  }

  // ---------- industry & keyword guidance ----------
  const INDUSTRY = [
    [/interior|architect|home|furniture|design|decor|build/i, { palettes: [4, 0, 10, 5], frames: ['arch', 'keystone', 'folded-ribbon'], typography: 'serif', icon: 'home', style: 'Editorial' }],
    [/tech|software|app|data|digital|ai\b|saas|cloud/i, { palettes: [3, 9, 7], frames: ['hexagon', 'orbit', 'negative-space'], typography: 'sans', icon: 'cloud', style: 'Geometric' }],
    [/financ|law|legal|account|insur|bank|consult/i, { palettes: [6, 3, 1], frames: ['shield', 'keystone', 'circle'], typography: 'serif', icon: 'shield', style: 'Premium' }],
    [/food|cafe|coffee|bake|restaurant|kitchen/i, { palettes: [0, 4, 10], frames: ['pill-badge', 'circle', 'arch'], typography: 'serif', icon: 'cup', style: 'Vintage' }],
    [/beauty|spa|wellness|yoga|skin|salon/i, { palettes: [8, 5, 2], frames: ['arch', 'circle', 'ring'], typography: 'serif', icon: 'sparkle', style: 'Minimal' }],
    [/fit|gym|sport|athlet|coach/i, { palettes: [9, 6, 0], frames: ['keystone', 'shield', 'split-diamond'], typography: 'sans', icon: 'bolt', style: 'Bold' }],
    [/fashion|apparel|jewel|luxury|boutique/i, { palettes: [6, 11, 8], frames: ['ring', 'corner-bracket', 'circle'], typography: 'serif', icon: 'diamond', style: 'Premium' }],
    [/school|edu|learn|academy|tutor/i, { palettes: [3, 1, 6], frames: ['shield', 'arch', 'pill-badge'], typography: 'serif', icon: 'book', style: 'Editorial' }],
    [/outdoor|travel|adventure|nature|garden|eco/i, { palettes: [1, 5, 4], frames: ['compass', 'arch', 'circle'], typography: 'sans', icon: 'mountain', style: 'Vintage' }],
  ];
  function guidance(spec) {
    const text = `${spec.industry || ''} ${spec.keywords || ''} ${spec.name || ''}`;
    const g = { palettes: [1, 4, 3], frames: ['circle', 'shield', 'arch'], typography: 'sans', icon: S.iconFor(text, spec.name), style: 'Editorial', folded: /fold|paper|origami|crease/i.test(text), warm: /warm|cozy|earth|terracotta/i.test(text), arch: /architect|arch|structur|build/i.test(text), playful: /playful|fun|friendly|round/i.test(text) };
    const hit = INDUSTRY.find(([re]) => re.test(text));
    if (hit) Object.assign(g, hit[1], { icon: hit[1].icon });
    if (g.warm) g.palettes = [4, 0, 10, ...g.palettes.filter((p) => ![4, 0, 10].includes(p))];
    if (g.arch && !g.frames.includes('arch')) g.frames.unshift('arch');
    if (/minimal|clean|simple/i.test(text)) g.style = 'Minimal';
    if (/premium|luxury|elegant/i.test(text)) g.style = 'Premium';
    if (/bold|strong|loud/i.test(text)) g.style = 'Bold';
    return g;
  }

  // ---------- glyph geometry: custom stroke letterforms & modular blocks ----------
  const STROKE = {
    A: [[[0, 6], [2, 0], [4, 6]], [[0.8, 3.8], [3.2, 3.8]]], B: [[[0, 6], [0, 0], [3, 0], [4, 1], [4, 2], [3, 3], [0, 3]], [[3, 3], [4, 4], [4, 5], [3, 6], [0, 6]]],
    C: [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5]]], D: [[[0, 0], [0, 6], [2.5, 6], [4, 4.5], [4, 1.5], [2.5, 0], [0, 0]]],
    E: [[[4, 0], [0, 0], [0, 6], [4, 6]], [[0, 3], [3, 3]]], F: [[[4, 0], [0, 0], [0, 6]], [[0, 3], [3, 3]]],
    G: [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 3.5], [2.5, 3.5]]], H: [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]],
    I: [[[2, 0], [2, 6]], [[1, 0], [3, 0]], [[1, 6], [3, 6]]], J: [[[4, 0], [4, 5], [3, 6], [1, 6], [0, 5]]],
    K: [[[0, 0], [0, 6]], [[4, 0], [0, 3.5]], [[1.4, 2.6], [4, 6]]], L: [[[0, 0], [0, 6], [4, 6]]],
    M: [[[0, 6], [0, 0], [2, 3.5], [4, 0], [4, 6]]], N: [[[0, 6], [0, 0], [4, 6], [4, 0]]],
    O: [[[1, 0], [3, 0], [4, 1], [4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0]]], P: [[[0, 6], [0, 0], [3, 0], [4, 1], [4, 2.5], [3, 3.5], [0, 3.5]]],
    Q: [[[1, 0], [3, 0], [4, 1], [4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0]], [[2.5, 4.5], [4, 6]]], R: [[[0, 6], [0, 0], [3, 0], [4, 1], [4, 2.5], [3, 3.5], [0, 3.5]], [[2, 3.5], [4, 6]]],
    S: [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 2], [1, 3], [3, 3], [4, 4], [4, 5], [3, 6], [1, 6], [0, 5]]], T: [[[0, 0], [4, 0]], [[2, 0], [2, 6]]],
    U: [[[0, 0], [0, 5], [1, 6], [3, 6], [4, 5], [4, 0]]], V: [[[0, 0], [2, 6], [4, 0]]], W: [[[0, 0], [1, 6], [2, 2.5], [3, 6], [4, 0]]],
    X: [[[0, 0], [4, 6]], [[4, 0], [0, 6]]], Y: [[[0, 0], [2, 3]], [[4, 0], [2, 3], [2, 6]]], Z: [[[0, 0], [4, 0], [0, 6], [4, 6]]],
    0: [[[1, 0], [3, 0], [4, 1], [4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0]], [[0.6, 5.2], [3.4, 0.8]]], 1: [[[1, 1], [2, 0], [2, 6]], [[1, 6], [3, 6]]],
    2: [[[0, 1], [1, 0], [3, 0], [4, 1], [4, 2], [0, 6], [4, 6]]], 3: [[[0, 0], [4, 0], [2, 2.5], [3, 2.5], [4, 3.5], [4, 5], [3, 6], [1, 6], [0, 5]]],
    4: [[[3, 6], [3, 0], [0, 4], [4, 4]]], 5: [[[4, 0], [0, 0], [0, 2.7], [3, 2.7], [4, 3.7], [4, 5], [3, 6], [0, 6]]],
    6: [[[3.5, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]]], 7: [[[0, 0], [4, 0], [1.5, 6]]],
    8: [[[1, 3], [0, 2], [0, 1], [1, 0], [3, 0], [4, 1], [4, 2], [3, 3], [1, 3], [0, 4], [0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [3, 3]]],
    9: [[[0.5, 6], [3, 6], [4, 5], [4, 1], [3, 0], [1, 0], [0, 1], [0, 2], [1, 3], [4, 3]]],
  };
  const BITMAP = {
    A: ['.###.', '#...#', '#####', '#...#', '#...#'], B: ['####.', '#...#', '####.', '#...#', '####.'], C: ['.####', '#....', '#....', '#....', '.####'],
    D: ['####.', '#...#', '#...#', '#...#', '####.'], E: ['#####', '#....', '####.', '#....', '#####'], F: ['#####', '#....', '####.', '#....', '#....'],
    G: ['.####', '#....', '#..##', '#...#', '.####'], H: ['#...#', '#...#', '#####', '#...#', '#...#'], I: ['#####', '..#..', '..#..', '..#..', '#####'],
    J: ['..###', '...#.', '...#.', '#..#.', '.##..'], K: ['#...#', '#..#.', '###..', '#..#.', '#...#'], L: ['#....', '#....', '#....', '#....', '#####'],
    M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'], N: ['#...#', '##..#', '#.#.#', '#..##', '#...#'], O: ['.###.', '#...#', '#...#', '#...#', '.###.'],
    P: ['####.', '#...#', '####.', '#....', '#....'], Q: ['.###.', '#...#', '#.#.#', '#..#.', '.##.#'], R: ['####.', '#...#', '####.', '#..#.', '#...#'],
    S: ['.####', '#....', '.###.', '....#', '####.'], T: ['#####', '..#..', '..#..', '..#..', '..#..'], U: ['#...#', '#...#', '#...#', '#...#', '.###.'],
    V: ['#...#', '#...#', '#...#', '.#.#.', '..#..'], W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'], X: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
    Y: ['#...#', '.#.#.', '..#..', '..#..', '..#..'], Z: ['#####', '...#.', '..#..', '.#...', '#####'],
    0: ['.###.', '#..##', '#.#.#', '##..#', '.###.'], 1: ['..#..', '.##..', '..#..', '..#..', '.###.'], 2: ['####.', '....#', '.###.', '#....', '#####'],
    3: ['####.', '....#', '.###.', '....#', '####.'], 4: ['#..#.', '#..#.', '#####', '...#.', '...#.'], 5: ['#####', '#....', '####.', '....#', '####.'],
    6: ['.###.', '#....', '####.', '#...#', '.###.'], 7: ['#####', '...#.', '..#..', '.#...', '.#...'], 8: ['.###.', '#...#', '.###.', '#...#', '.###.'], 9: ['.###.', '#...#', '.####', '....#', '.###.'],
  };
  function strokeGlyphD(ch) {
    return (STROKE[ch.toUpperCase()] || STROKE.O).map((pl) => 'M' + pl.map(([x, y]) => `${x} ${y}`).join(' L')).join(' ');
  }
  function bitmapGlyphD(ch, gap = 0.12) {
    const rows = BITMAP[ch.toUpperCase()] || BITMAP.O, out = [];
    rows.forEach((row, y) => Array.from(row).forEach((c, x) => { if (c === '#') out.push(`M${x + gap} ${y + gap}H${x + 1 - gap}V${y + 1 - gap}H${x + gap}Z`); }));
    return out.join('');
  }

  // ---------- helpers ----------
  const k240 = (box) => box.w / 240;
  // Centre a line of text optically on (cx, cy) inside maxW; returns a text layer
  function lettersLayer(text, cx, cy, size, maxW, o) {
    const l = L.text(text, cx - maxW / 2, 0, maxW, size * 1.05, { align: 'center', lh: 1, ...o, size });
    S.fit(l, 12);
    l.y = cy - l.size * 0.44;
    l.h = l.size * 1.05;
    return l;
  }
  function frameLayer(id, box, color, spec, o = {}) {
    const f = FRAMES[id];
    if (!f) return null;
    const stroke = f.kind === 'stroke', st = typeface(spec).st;
    const edges = spec.edges || 'original';
    const l = S.pathLayer(f.d, box, { vb: [240, 240], name: f.name, key: 'frame', role: 'frame', fill: stroke ? null : color, ...o });
    Object.assign(l, { x: box.x, y: box.y, w: box.w, h: box.h });
    if (stroke) { l.stroke = color; l.sw = st.frameStroke * k240(box) * 1.2; l.cap = edges === 'sharp' ? 'butt' : 'round'; }
    // Edge treatment: a same-colour outline with round/bevel/miter joins softens or sharpens every corner
    if (!stroke && edges !== 'original') { l.stroke = color; l.sw = (edges === 'rounded' ? 22 : edges === 'beveled' ? 14 : 2) * k240(box); l.join = edges === 'rounded' ? 'round' : edges === 'beveled' ? 'bevel' : 'miter'; }
    return l;
  }
  const bboxOf = (layers) => {
    const vis = layers.filter((l) => !l.hidden && !l.cutOnly);
    if (!vis.length) return { x: 0, y: 0, w: SIZE, h: SIZE };
    const x0 = Math.min(...vis.map((l) => Math.min(l.x, l.x + l.w))), y0 = Math.min(...vis.map((l) => Math.min(l.y, l.y + l.h)));
    const x1 = Math.max(...vis.map((l) => Math.max(l.x, l.x + l.w))), y1 = Math.max(...vis.map((l) => Math.max(l.y, l.y + l.h)));
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };
  // Measured ink box of a centred text layer (cap height approximation)
  function textInk(l) {
    const w = Math.min(l.w, S.measure(String(l.text), l)), cx = l.align === 'center' ? l.x + l.w / 2 : l.x + w / 2, base = l.y + l.size * 0.8;
    return { x: cx - w / 2, y: base - l.size * 0.72, w, h: l.size * 0.72, base };
  }

  // ---------- builders ----------
  function buildLetterMark(spec, pal, box) {
    const letters = deriveLetters(spec.name, spec.letters), tf = typeface(spec), st = tf.st, out = [];
    const con = spec.construction || 'enclosed', fid = spec.frame;
    const tOpts = (color) => ({ font: tf.font, weight: tf.weight, ...(spec.refined?{fontFallback:spec.typography==='serif'?'serif':spec.typography==='mono'?'monospace':'sans-serif'}:{}), color, ls: (spec.ls ?? st.ls) * 100, name: 'Letters', key: 'letters', role: 'letters' });
    const n=letterCount(letters),form=+spec.formVariation||0,refined=!!spec.refined;
    if (con === 'enclosed' || con === 'negative') {
      const id = FRAMES[fid] && FRAMES[fid].use.includes(con) ? fid : framesFor(con)[0], f = FRAMES[id], k = k240(box);
      out.push(frameLayer(id, box, pal.symbol, spec));
      const [tx, ty, ts] = f.text, size = Math.min(ts, 237 / Math.max(1, n) * 1.05) * k * (st.weightK > 1 ? 0.95 : 1);
      const maxW = (f.kind === 'filled' ? 150 : 170) * k;
      const lt = lettersLayer(letters, box.x + tx * k, box.y + (ty - ts * 0.36) * k, size, maxW, tOpts(con === 'negative' ? '#000000' : f.kind === 'filled' ? pal.letter : pal.ink));
      if (con === 'negative') Object.assign(lt, { cut: ['frame'], cutOnly: true, name: 'Letters (cut-out)' });
      out.push(lt);
      if (con === 'negative' && st.weightK <= 0.7) out.push(L.rect(box.x + box.w * 0.42, box.y + box.h * 0.83, box.w * 0.16, box.h * 0.012, pal.accent, { key: 'accent', role: 'accent', name: 'Accent rule' }));
    } else if (con === 'integrated') {
      const kind = INTEGRATED[fid] ? fid : 'folded';
      const size = box.h * (n > 2 ? 0.36 : 0.5) * (form===1?.84:1);
      const lt = lettersLayer(letters, box.x + box.w * (form===1?.47:.5), box.y + box.h * (form===1?.58:.52), size, box.w * 0.83, tOpts(pal.ink));
      const g = textInk(lt), pad = g.h * 0.16;
      if (kind === 'folded') {
        // a paper band folds over the cap line, with a crease that follows the letters
        const top = g.y - pad * 0.2, bandH = g.h * 0.3, x0 = g.x - g.h * 0.22, x1 = g.x + g.w + g.h * 0.32;
        out.push(L.poly(x0, top - bandH, x1 - x0, bandH, [[0, 1], [0.18, 0], [1, 0], [0.86, 1]], pal.symbol, { key: 'fold-band', role: 'integrated', computed: true, name: 'Fold band' }));
        out.push(L.poly(x0 + (x1 - x0) * 0.62, top - bandH, (x1 - x0) * 0.24, bandH * 1.9, [[0, 0], [1, 0], [0.3, 1]], mix(pal.symbol, '#000000', 0.22), { key: 'fold-crease', role: 'integrated', computed: true, name: 'Fold crease (shadow)' }));
        out.push(lt);
        out.push(L.poly(g.x + g.w - g.h * 0.08, g.base - g.h * 0.36, g.h * 0.42, g.h * 0.5, [[0, 1], [1, 0], [1, 1]], pal.accent, { key: 'fold-tab', role: 'integrated', computed: true, name: 'Fold tab' }));
      } else if (kind === 'interwoven') {
        const sw = Math.max(6, g.h * 0.08) * (st.weightK || 1);
        out.push(L.line(g.x - g.h * 0.3, g.y + g.h * 0.08, g.x + g.w * 0.62, g.y - g.h * 0.32, pal.symbol, sw, { key: 'weave-top', role: 'integrated', computed: true, name: 'Weave (behind)' }));
        out.push(lt);
        out.push(L.line(g.x + g.w * 0.3, g.base + g.h * 0.3, g.x + g.w + g.h * 0.3, g.base - g.h * 0.12, pal.accent, sw, { key: 'weave-bottom', role: 'integrated', computed: true, name: 'Weave (over)', cut: ['letters'], cutGap: sw * 0.6, cutOnly: false }));
      } else {
        const bw = g.w + g.h * 0.5, sw = Math.max(5, g.h * 0.07);
        out.push(L.rect(g.x - g.h * 0.25, g.y - g.h * 0.26, bw, sw, pal.symbol, { key: 'bar-top', role: 'integrated', computed: true, name: 'Lintel bar' }));
        out.push(lt);
        out.push(L.rect(g.x - g.h * 0.25, g.base + g.h * 0.2, bw, sw, pal.symbol, { key: 'bar-bottom', role: 'integrated', computed: true, name: 'Base bar' }));
        out.push(L.rect(g.x - g.h * 0.25, g.y - g.h * 0.26, sw, g.h * 1.46 + sw, pal.accent, { key: 'bar-post', role: 'integrated', computed: true, name: 'Column' }));
      }
    } else if (con === 'custom' || con === 'modular') {
      const chars = Array.from(letters.replace(/\s+/g, '')).slice(0, 3), unitW = con === 'custom' ? 4 : 5, unitH = con === 'custom' ? 6 : 5, gapU = con === 'custom' ? 1.6 : 1;
      const framed = FRAMES[fid] && fid !== 'none', share = (framed ? (FRAMES[fid].kind === 'stroke' ? 0.52 : 0.58) : 0.88)*(form===1?(refined?.90:.78):1);
      if(refined&&con==='modular'&&form===2){
        const u=box.w*(chars.length>2?.105:.13), spacing=3.8*u, advance=3.12*u;
        chars.forEach((ch,i)=>out.push({id:S.lid(),type:'path',key:'glyph-'+i,role:'letters',name:'Letter '+ch+' (modular)',computed:true,d:bitmapGlyphD(ch,.06),vb:[5,5],x:box.x+box.w/2-(4.8*u+spacing*(chars.length-1))/2+i*spacing,y:box.y+box.h/2-(5*u+advance*(chars.length-1))/2+i*advance,w:4.8*u,h:5*u,fill:i%2&&contrast(pal.symbol,pal.background)>=4.5?pal.symbol:pal.ink,glyph:ch}));
        return out;
      }
      const totalU = chars.length * unitW + (chars.length - 1) * gapU, unit = Math.min((box.w * share) / totalU, (box.h * share * 0.85) / unitH);
      let x = box.x + (box.w - totalU * unit) / 2;
      const y = box.y + (box.h - unitH * unit) / 2 + (!refined&&form===1?box.h*.083:0);
      if (FRAMES[fid] && fid !== 'none') out.push(frameLayer(fid, box, pal.symbol, spec, { fill: FRAMES[fid].kind === 'filled' ? mix(pal.symbol, pal.background, 0.75) : null }));
      chars.forEach((ch, i) => {
        const col = i === chars.length - 1 && chars.length > 1 ? pal.symbol : pal.ink;
        if (con === 'custom') out.push({ id: S.lid(), type: 'path', key: `glyph-${i}`, role: 'letters', computed: true, name: `Letter ${ch} (custom)`, d: strokeGlyphD(ch), vb: [4, 6], x, y:y+(refined&&form===1?(i%2?.12:-.12)*box.h:0), w: unitW * unit, h: unitH * unit, fill: null, stroke: col, sw: unit * (refined?.77:.9) * st.weightK, cap: st.weightK > 1 ? 'square' : 'round', join: 'round', glyph: ch });
        else out.push({ id: S.lid(), type: 'path', key: `glyph-${i}`, role: 'letters', computed: true, name: `Letter ${ch} (modular)`, d: bitmapGlyphD(ch,refined?.055:.12), vb: [5, 5], x, y:y+(refined&&form===1?(i%2?.07:-.07)*box.h:0), w: unitW * unit, h: unitH * unit, fill: col, glyph: ch });
        x += (unitW + gapU) * unit;
      });
    } else if (con === 'interlock') {
      const chars=Array.from(letters.replace(/\s+/g,'')).slice(0,3), framed=FRAMES[fid]&&fid!=='none';
      // Keep earlier saved designs unchanged. New concepts have explicit form variation.
      if(!Number.isInteger(spec.formVariation)){
        const size=box.h*(chars.length>2?.46:.6),step=size*.42,x0=box.x+box.w/2-step*(chars.length-1)/2;
        if(framed)out.push(frameLayer(fid,box,pal.symbol,spec,{fill:FRAMES[fid].kind==='filled'?mix(pal.symbol,pal.background,.78):null}));
        chars.forEach((ch,i)=>{
          const layer=lettersLayer(ch,x0+i*step,box.y+box.h*(.5+(i%2?.06:-.04)),size,size*1.2,{...tOpts(i%2?pal.symbol:pal.ink),key:`letter-${i}`,name:`Letter ${ch}`});
          if(i>0)Object.assign(layer,{cut:[`letter-${i-1}`],cutGap:size*.035,cutOnly:false});out.push(layer);
        });
      }else{
        const f=INTERLOCK_FORMS[form%INTERLOCK_FORMS.length], surface=framed&&FRAMES[fid].kind==='filled'?mix(pal.symbol,pal.background,.91):pal.background;
        if(framed){const frame=frameLayer(fid,box,pal.symbol,spec,{fill:surface===pal.background?null:surface});if(refined&&fid==='ring')frame.sw*=.58;out.push(frame);}
        const strong=[pal.ink,pal.symbol,pal.accent,'#ffffff','#111111'].find(c=>contrast(c,surface)>=4.5)||pal.ink;
        const second=[pal.symbol,pal.accent,pal.ink].find(c=>c!==strong&&contrast(c,surface)>=4.5)||strong;
        const styleScale=spec.style==='Vintage'?(refined?.95:.88):spec.style==='Premium'?.93:1;
        let size=box.h*(framed?.48:.59)*styleScale*(chars.length>2?.86:1);
        const scaleAt=(i)=>i===0?f.first:1;
        const make=(base)=>{
          const widths=chars.map((ch,i)=>S.measure(ch,{font:tf.font,weight:tf.weight,size:base*scaleAt(i),ls:0}));
          const delta=[0];for(let i=1;i<widths.length;i++)delta.push(delta[i-1]+(widths[i-1]+widths[i])*.5*f.spacing);
          const min=Math.min(...widths.map((w,i)=>delta[i]-w/2)),max=Math.max(...widths.map((w,i)=>delta[i]+w/2)),offset=(min+max)/2;
          return {span:max-min,centres:delta.map(v=>v-offset)};
        };
        let model=make(size),limit=box.w*(framed?.69:.82);if(model.span>limit){size*=limit/model.span;model=make(size);}
        chars.forEach((ch,i)=>{
          const yShift=chars.length===2?(i===0?-f.rise/2:f.rise/2):(i===1?f.rise/2:-f.rise/2);
          const l=lettersLayer(ch,box.x+box.w/2+model.centres[i],box.y+box.h*.50+size*yShift,size*scaleAt(i),size*1.3,{...tOpts(i%2?second:strong),key:`letter-${i}`,name:`Letter ${ch}`,ls:0});
          if(i>0)Object.assign(l,{cut:[`letter-${i-1}`],cutGap:Math.max(2.5,size*(spec.style==='Vintage'?.018:.025)),cutOnly:false});out.push(l);
        });
        if(spec.style==='Vintage'&&framed&&fid!=='none'&&!refined){
          const y=box.y+box.h*.78,w=box.w*.095,x=box.x+box.w/2;
          out.push(L.line(x-w,y,x+w,y,second,Math.max(2.8,box.w*.009),{key:'heritage-rule',role:'accent',name:'Heritage rule'}));
        }
      }
    } else if (con === 'letter-icon') {
      const id = FRAMES[fid] && FRAMES[fid].use.includes('letter-icon') ? fid : 'compass', k = k240(box), f = FRAMES[id];
      const shift=form===1?-.07:form===2?.075:0;
      const lt = lettersLayer(letters, box.x + f.text[0] * k + box.w*shift, box.y + (f.text[1] - f.text[2] * 0.36) * k, f.text[2] * k * (n > 1 ? 0.75 : 1)*(form===2?.77:1), box.w * 0.7, tOpts(pal.ink));
      out.push(lt);
      if (id === 'compass') out.push(frameLayer(id, box, pal.accent, spec, { key: 'symbol', role: 'symbol', name: 'Compass star' }));
      else out.push(frameLayer(id, box, pal.symbol, spec));
      const ic = spec.icon || guidance(spec).icon, g = textInk(lt), s = g.h * 0.55;
      const iconX=form===1?g.x+g.w*.48:form===2?g.x-s*.22:Math.min(box.x + box.w - s - box.w * 0.06, g.x + g.w + s * 0.15);
      const iconY=form===1?g.y-s*1.05:form===2?g.base+s*.34:g.y-s*.35;
      out.push(...S.iconLayers(ic, iconX, iconY, s, { main: pal.symbol, accent: pal.accent, cut: pal.background }, 'Icon').map((l, i) => ({ ...l, key: `icon-${i}`, role: 'symbol' })));
    }
    return out.filter(Boolean);
  }

  function buildSymbol(spec, pal, box) {
    const kind = spec.symbol || (guidance(spec).folded ? 'folded' : guidance(spec).arch ? 'arch' : 'icon'), out = [];
    if (kind === 'folded') {
      const x = box.x + box.w * 0.12, y = box.y + box.h * 0.12, w = box.w * 0.76, h = box.h * 0.76;
      out.push(L.poly(x, y, w, h, [[0, 0], [0.62, 0], [0.62, 0.38], [0, 1]], pal.symbol, { key: 'fold-a', role: 'symbol', name: 'Fold panel A' }));
      out.push(L.poly(x, y, w, h, [[0.62, 0], [1, 0.38], [0.62, 0.38]], mix(pal.symbol, '#ffffff', 0.35), { key: 'fold-b', role: 'symbol', name: 'Fold flap' }));
      out.push(L.poly(x, y, w, h, [[0.62, 0.38], [1, 0.38], [1, 1], [0.24, 1]], pal.accent, { key: 'fold-c', role: 'symbol', name: 'Fold panel B' }));
    } else if (kind === 'arch') {
      out.push(S.pathLayer(FRAMES.arch.d, { x: box.x + box.w * 0.1, y: box.y + box.h * 0.08, w: box.w * 0.8, h: box.h * 0.84 }, { vb: [240, 240], fill: pal.symbol, key: 'arch', role: 'symbol', name: 'Arch' }));
      out.push(L.rect(box.x + box.w * 0.36, box.y + box.h * 0.46, box.w * 0.28, box.h * 0.46, pal.background, { key: 'doorway', role: 'symbol', name: 'Doorway', radius: box.w * 0.14 }));
      out.push(L.rect(box.x + box.w * 0.1, box.y + box.h * 0.9, box.w * 0.8, box.h * 0.04, pal.accent, { key: 'step', role: 'accent', name: 'Step' }));
    } else if (kind === 'abstract') {
      const r = S.rng(`${spec.name}|abs|${spec.seed || 0}`), g = box.w / 2, cols = [pal.symbol, pal.accent, pal.ink, mix(pal.symbol, '#ffffff', 0.4)];
      for (let i = 0; i < 4; i++) {
        const cx = box.x + (i % 2) * g, cy = box.y + Math.floor(i / 2) * g, col = cols[(i + S.hash(spec.name || '')) % 4], t = r.int(3);
        if (t === 0) out.push(L.circle(cx + g / 2, cy + g / 2, g * 0.44, col, { key: `abs-${i}`, role: 'symbol' }));
        else if (t === 1) out.push(L.rect(cx + g * 0.06, cy + g * 0.06, g * 0.88, g * 0.88, col, { key: `abs-${i}`, role: 'symbol', radius: g * 0.18 }));
        else out.push(L.poly(cx + g * 0.06, cy + g * 0.06, g * 0.88, g * 0.88, r.pick([[[0, 0], [1, 0], [0, 1]], [[1, 0], [1, 1], [0, 1]]]), col, { key: `abs-${i}`, role: 'symbol' }));
      }
    } else {
      out.push(L.circle(box.x + box.w / 2, box.y + box.h / 2, box.w * 0.48, pal.symbol, { key: 'symbol-bg', role: 'symbol', name: 'Symbol background' }));
      out.push(...S.iconLayers(spec.icon || guidance(spec).icon, box.x + box.w * 0.22, box.y + box.h * 0.22, box.w * 0.56, { main: pal.letter, accent: pal.accent, cut: pal.symbol }, 'Icon').map((l, i) => ({ ...l, key: `icon-${i}`, role: 'symbol' })));
    }
    return out;
  }

  const ORIGINAL_MARKS = {
    orbit: ['M8 55C12 27 33 10 56 10L48 36C33 39 26 52 27 68L8 55Z','M92 45C88 73 67 90 44 90L52 64C67 61 74 48 73 32L92 45Z'],
    prism: ['M9 72L45 8L61 36L37 79Z','M55 87L78 48L92 72L79 92Z'],
    horizon: ['M8 63C28 30 53 21 92 18L78 39C50 41 32 51 16 74Z','M18 77C41 61 66 58 92 55L80 75C54 77 36 82 23 89Z'],
    fox: ['M13 13L41 32L59 32L87 13L86 61L50 91L14 61Z','M17 53L50 72L83 53L50 86Z'],
    owl: ['M9 15L32 26Q50 16 68 26L91 15L88 57Q87 86 50 94Q13 86 12 57Z','M18 49Q21 28 48 42L50 51L52 42Q79 28 82 49Q82 69 50 80Q18 69 18 49Z'],
    bear: ['M15 45C-1 18 23 6 38 27Q50 24 62 27C77 6 101 18 85 45Q93 92 50 92Q7 92 15 45Z','M25 67Q25 50 50 50Q75 50 75 67Q73 86 50 88Q27 86 25 67Z'],
  };
  const MARK_CHOICES = { abstract: ['orbit','prism','horizon'], mascot: ['fox','owl','bear'] };
  function originalMark(spec, pal, box) {
    const mascot = spec.type === 'mascot', choices = MARK_CHOICES[spec.type];
    const [body, detail] = ORIGINAL_MARKS[choices.includes(spec.treatment) ? spec.treatment : choices[0]];
    if(spec.formVariation===1){const k=box.w;box={x:box.x+k*.10,y:box.y+k*.06,w:k*.8,h:k*.88};}
    const shape = (d, fill, key, name) => S.pathLayer(d, box, { vb: [100,100], fill, key, role: 'symbol', name });
    const layers = [shape(body,pal.symbol,'mark-body',mascot?'Mascot silhouette':'Abstract silhouette'),shape(detail,pal.accent,'mark-detail','Accent shape')];
    if (mascot) {
      for (const eye of [35,65]) layers.push(L.circle(box.x+box.w*eye/100,box.y+box.h*.48,box.w*.038,pal.letter,{key:'eye-'+eye,role:'symbol',name:'Eye'}));
      layers.push(shape('M45 66H55L50 72Z',pal.ink,'mascot-nose','Nose'));
    }
    return layers;
  }

  function nameLayer(spec, pal, x, y, w, h, align = 'center') {
    const tf = typeface(spec), st = tf.st, caps = spec.type !== 'wordmark' || (spec.treatment || 'clean') === 'clean';
    const text = spec.name || 'Brand';
    const l = L.text(caps && spec.style !== 'Editorial' ? text : text, x, y, w, h, { font: tf.font, weight: tf.weight, ...(spec.refined?{fontFallback:spec.typography==='serif'?'serif':spec.typography==='mono'?'monospace':'sans-serif'}:{}), size: h * 0.82, color: pal.ink, align, lh: 1, ls: h * (spec.ls ?? st.ls) * (caps ? 1.4 : 1), name: 'Business name', key: 'name', role: 'name' });
    return S.fit(l, 10);
  }

  function buildWordmark(spec, pal) {
    const W = 1400, H = 420, out = [], t = spec.treatment || 'clean';
    const nl = nameLayer(spec, pal, 80, 120, W - 160, 180);
    if(spec.refined&&['clean','double-rule','end-mark'].includes(t)){
      const cropW=1200,H=420, align=t==='end-mark'?'left':'center', margin=t==='end-mark'?105:90;
      const main=nameLayer(spec,pal,margin,t==='double-rule'?125:120,cropW-2*margin,156,align);
      main.ls=main.size*(spec.style==='Vintage'?.015:spec.style==='Premium'?.055:.018);
      S.fit(main,10);const g=textInk(main),ink=contrast(pal.accent,pal.background)>=3?pal.accent:pal.ink,mid=cropW/2;
      out.push(main);
      if(t==='double-rule'){
        const width=Math.min(270,Math.max(85,g.w*.45));
        out.push(L.rect(mid-width/2,g.y-28,width,5,ink,{key:'masthead-rule',role:'accent',name:'Masthead rule'}));
        out.push(L.rect(mid-18,g.base+28,36,5,ink,{key:'base-rule',role:'accent',name:'Closing rule'}));
      }else if(t==='end-mark'){
        out.push(L.rect(margin-29,g.y-7,4,g.h+14,ink,{key:'signature-line',role:'accent',name:'Editorial margin'}));
      }
      return {w:cropW,h:H,layers:out};
    }
    if (t === 'split') {
      const name = String(spec.name || ''), half = Math.ceil(Array.from(name).length / 2);
      nl.text = name.slice(0, half); nl.align = 'right'; nl.w = (W - 160) / 2; nl.name = 'Name (part 1)';
      const second = { ...nl, id: S.lid(), key: 'name-2', text: name.slice(half), align: 'left', x: W / 2, color: pal.symbol, name: 'Name (part 2)', weight: Math.min(900, (nl.weight || 400) + 200) };
      S.fit(nl); S.fit(second); second.size = nl.size = Math.min(nl.size, second.size); out.push(nl, second);
    } else out.push(nl);
    const g = textInk(t === 'split' ? { ...nl, x: 80, w: W - 160, align: 'center', text: spec.name } : nl);
    if (t === 'accent') out.push(L.poly(g.x + g.w * 0.02, g.y - g.h * 0.32, g.h * 0.45, g.h * 0.24, [[0, 1], [0.4, 0], [1, 0], [0.6, 1]], pal.accent, { key: 'accent', role: 'accent', name: 'Accent fold' }));
    if (t === 'underline') out.push(S.pathLayer('M0 20 C 120 -6 240 34 360 10 C 420 -2 470 6 500 14', { x: g.x, y: g.base + g.h * 0.18, w: g.w, h: g.h * 0.22 }, { fill: null, stroke: pal.accent, sw: 10, cap: 'round', key: 'swash', role: 'accent', name: 'Underline swash' }));
    if (t === 'double-rule' || t === 'end-mark') {
      const ink=contrast(pal.accent,pal.background)>=3?pal.accent:pal.ink,h=Math.max(4,g.h*.035);
      if(t==='double-rule'){
        out.push(L.rect(g.x,g.y-g.h*.21,g.w,h,ink,{key:'masthead-rule',role:'accent',name:'Top rule'}));
        out.push(L.rect(g.x,g.base+g.h*.14,g.w,h,ink,{key:'base-rule',role:'accent',name:'Bottom rule'}));
      }else out.push(L.circle(Math.min(W-55,g.x+g.w+g.h*.21),g.base-g.h*.13,g.h*.075,ink,{key:'end-point',role:'accent',name:'Signature point'}));
    }
    if (t === 'clean') out.push(L.rect(g.x, g.base + g.h * 0.32, g.h * 0.6, g.h * 0.07, pal.accent, { key: 'accent', role: 'accent', name: 'Accent rule' }));
    return { w: W, h: H, layers: out };
  }

  function buildEmblem(spec, pal) {
    const box = { x: 60, y: 60, w: 480, h: 480 }, frame = FRAMES[spec.frame] && FRAMES[spec.frame].use.includes('emblem') ? spec.frame : 'circle', out = [];
    out.push(frameLayer(frame, box, pal.symbol, spec));
    out.push(L.ellipse(box.x + 34, box.y + 34, box.w - 68, box.h - 68, null, { stroke: pal.letter, sw: 4, key: 'inner-ring', role: 'frame', name: 'Inner ring', opacity: 0.8 }));
    const inner = { x: 200, y: 150, w: 200, h: 200 };
    out.push(...(spec.symbol ? buildSymbol(spec, { ...pal, symbol: pal.letter, letter: pal.symbol }, inner) : buildLetterMark({ ...spec, construction: 'enclosed', frame: 'none' }, { ...pal, ink: pal.letter }, inner).filter((l) => l.role === 'letters')));
    out.push(L.rect(110, 360, 380, 74, pal.accent, { key: 'banner', role: 'accent', name: 'Banner', radius: 6 }));
    const nl = nameLayer(spec, { ...pal, ink: readableOn(pal.accent, pal.ink, '#ffffff') }, 124, 372, 352, 50);
    out.push(nl);
    const tag = L.text(String(spec.industry || 'EST. ' + new Date().getFullYear()).toUpperCase(), 160, 450, 280, 30, { font: typeface(spec).font, weight: 700, size: 20, ls: 4, color: pal.letter, align: 'center', key: 'tagline', role: 'name', name: 'Tagline' });
    out.push(S.fit(tag, 10));
    return { w: SIZE, h: SIZE, layers: out };
  }

  // Base (pre-override) doc for a spec
  const AI_FORMS=['open-corner','off-center-mark','linear-signature','round-seal','top-notch','split-brackets'];
  function applyDirection(spec, doc, pal) {
    const form=spec.directionForm;
    if(!AI_FORMS.includes(form))return;
    const W=doc.w,H=doc.h,m=Math.min(W,H),x=m*.105,y=m*.11,sw=m*.015,a=pal.accent;
    const opt=(k,name)=>({key:'dir-'+k,role:'accent',name});
    const word=spec.type==='wordmark'&&doc.layers.find(l=>l.key==='name');
    if(word){word.align=form==='off-center-mark'?'left':form==='linear-signature'?'right':'center';if(form==='top-notch')word.y+=H*.035;}
    const line=(x1,y1,x2,y2,k)=>L.line(x1,y1,x2,y2,a,sw,{...opt(k,'Direction stroke'),cap:'round'});
    let shapes=[];
    if(form==='open-corner')shapes=[line(x,y,x+m*.21,y,'a'),line(x,y,x,y+m*.17,'b')];
    if(form==='off-center-mark')shapes=[L.poly(x,H-y-m*.095,m*.125,m*.095,[[0,1],[.55,0],[1,.25],[.45,1]],a,opt('a','Cut-paper accent'))];
    if(form==='linear-signature')shapes=[line(W-x-m*.36,H-y,W-x,H-y,'a')];
    if(form==='round-seal')shapes=[L.ellipse(x*.55,y*.55,W-x*1.1,H-y*1.1,null,{stroke:a,sw,...opt('a','Open oval seal')})];
    if(form==='top-notch')shapes=[L.poly(W*.5-m*.06,y,m*.12,m*.11,[[0,0],[1,0],[.5,1]],a,opt('a','Triangular notch'))];
    if(form==='split-brackets')shapes=[line(x,y,x,H-y,'a'),line(W-x,H-y,W-x-m*.15,H-y,'b')];
    doc.layers.push(...shapes);
  }
  function customDirections(input, plans) {
    if(!Array.isArray(plans))return [];
    const type=['wordmark','lettermark','monogram','combination'].includes(input.type)?input.type:'wordmark';
    return plans.slice(0,3).filter(p=>p&&AI_FORMS.includes(p.form)&&Object.hasOwn(STYLES,p.style)&&['sans','serif','mono'].includes(p.typography)&&S.isHex(p.ink)&&S.isHex(p.accent)).map((p,i)=>{
      const cons=constructionsFor({...input,type});
      const construction=cons.length?cons[i%cons.length]:undefined;
      const frame=construction?framesFor(construction)[(i+1)%framesFor(construction).length]:undefined;
      return {name:input.name,letters:input.letters,industry:input.industry,keywords:input.keywords,type,style:p.style,typography:p.typography,
        treatment:type==='wordmark'?['clean','accent','underline'][i]:undefined,construction,frame,
        directionForm:p.form,directionName:String(p.name||'').slice(0,45),palette:i,colors:{letter:p.ink,accent:p.accent},overrides:{},extras:[]};
    });
  }

  function baseDoc(spec) {
    const pal = palette(spec), box = { x: 72, y: 72, w: 456, h: 456 };
    let doc;
    if (spec.type === 'wordmark') doc = buildWordmark(spec, pal);
    else if (spec.type === 'emblem') doc = buildEmblem(spec, pal);
    else if (MARK_CHOICES[spec.type]) doc = { w: SIZE, h: SIZE, layers: originalMark(spec, pal, box) };
    else if (spec.type === 'symbol') doc = { w: SIZE, h: SIZE, layers: buildSymbol(spec, pal, box) };
    else if (spec.type === 'combination') {
      const mark = spec.symbol ? buildSymbol(spec, pal, { x: 60, y: 60, w: 380, h: 380 }) : buildLetterMark(spec, pal, { x: 60, y: 60, w: 380, h: 380 });
      mark.forEach((l) => (l.mark = true));
      const nl = nameLayer(spec, pal, 480, 170, 980, 160, 'left');
      const tag = S.fit(L.text(String(spec.industry || '').toUpperCase(), 484, 330, 900, 44, { font: typeface(spec).font, weight: 600, size: 30, ls: 8, color: pal.symbol, key: 'tagline', role: 'name', name: 'Tagline' }), 10);
      doc = { w: 1500, h: 500, layers: [...mark, nl, ...(spec.industry ? [tag] : [])] };
    } else doc = { w: SIZE, h: SIZE, layers: buildLetterMark(spec, pal, box) };
    applyDirection(spec,doc,pal);
    doc.bg = null;
    doc.name = `${spec.name || 'Logo'} — ${TYPES[spec.type] || 'Logo'}`;
    for (const l of doc.layers) if (!l.key) l.key = (l.role || 'layer') + '-' + doc.layers.indexOf(l);
    for (const l of doc.layers) l.id = 'k-' + l.key; // stable ids so edits map back to keys
    return doc;
  }

  // ---------- manual edits as per-key overrides ----------
  const EDITABLE = ['x', 'y', 'w', 'h', 'rot', 'fill', 'stroke', 'sw', 'color', 'font', 'size', 'weight', 'ls', 'lh', 'align', 'text', 'd', 'vb', 'pts', 'radius', 'opacity', 'hidden', 'outline', 'italic', 'join', 'cap', 'shape', 'src', 'iw', 'ih', 'name'];
  const COLOR_KEYS = ['fill', 'stroke', 'color'];
  const GEOMETRY_KEYS = ['x', 'y', 'w', 'h', 'd', 'vb', 'pts', 'size'];
  function build(spec) {
    const doc = baseDoc(spec), ov = spec.overrides || {};
    doc.layers = doc.layers.map((l) => (ov[l.key] ? { ...l, ...ov[l.key] } : l));
    for (const x of spec.extras || []) doc.layers.push({ ...x });
    if (Array.isArray(spec.layerOrder)&&spec.layerOrder.length) {
      const order=new Map(spec.layerOrder.map((k,i)=>[k,i]));
      doc.layers.sort((a,b)=>(order.get(a.key)??Number.MAX_SAFE_INTEGER)-(order.get(b.key)??Number.MAX_SAFE_INTEGER));
    }
    doc.logo = { spec: JSON.parse(JSON.stringify({ ...spec, overrides: undefined, extras: undefined })) };
    return doc;
  }
  // Compare an edited doc with the generated base: returns the overrides/extras to store
  function diff(spec, edited) {
    const base = baseDoc(spec), byKey = new Map(base.layers.map((l) => [l.key, l])), overrides = {}, extras = [], layerOrder = [];
    for (const l of edited.layers) {
      // generated layers keep their stable id 'k-<key>'; anything else (added, duplicated) is an extra
      const b = l.key && l.id === 'k-' + l.key && byKey.get(l.key);
      if (!b) { const key = l.key && !byKey.has(l.key) ? l.key : `extra-${extras.length}-${String(l.id).slice(-4)}`; extras.push({ ...l, key, id: l.id }); layerOrder.push(key); continue; }
      layerOrder.push(b.key);
      const o = {};
      for (const k of EDITABLE) if (l[k] !== undefined && JSON.stringify(l[k]) !== JSON.stringify(b[k])) o[k] = l[k];
      if (Object.keys(o).length) overrides[l.key] = o;
    }
    for (const b of base.layers) if (!edited.layers.some((l) => l.id === 'k-' + b.key)) overrides[b.key] = { hidden: true };
    return { overrides, extras, layerOrder };
  }
  // Apply a structural change (letters, frame, construction, style, typography, palette, edges)
  function change(spec, patch) {
    const next = { ...spec, ...patch, overrides: { ...(spec.overrides || {}) } };
    const structural = ['frame', 'construction', 'type', 'treatment', 'symbol', 'icon'].some((k) => k in patch);
    const rename = 'letters' in patch || 'name' in patch;
    const typeChange = ['style', 'typography', 'font'].some((k) => k in patch);
    for (const key of Object.keys(next.overrides)) {
      const o = { ...next.overrides[key] };
      // palette switch: one click recolours everything (individual colour overrides are cleared)
      if ('palette' in patch) COLOR_KEYS.forEach((k) => delete o[k]);
      // new letters or base shape: recompute dependent geometry; letter text follows the input
      if (structural) { GEOMETRY_KEYS.forEach((k) => delete o[k]); delete o.text; delete o.name; }
      else if (rename && /^(?:name(?:-2)?|letters|glyph-\d+|letter-\d+)$/.test(key)) { GEOMETRY_KEYS.forEach((k) => delete o[k]); delete o.text; }
      if (typeChange) ['font', 'weight', 'size', 'ls', 'sw'].forEach((k) => delete o[k]);
      if (Object.keys(o).length) next.overrides[key] = o; else delete next.overrides[key];
    }
    return next;
  }
  // Edits to the letters text in the editor update the input itself (so geometry recomputes)
  function absorb(spec, edited) {
    const { overrides, extras, layerOrder } = diff(spec, edited);
    let next = { ...spec, overrides, extras, layerOrder };
    const lo = overrides.letters;
    if (lo && typeof lo.text === 'string' && ['lettermark', 'monogram', 'combination'].includes(spec.type)) next = change(next, { letters: lo.text });
    const no = overrides.name;
    if (no && typeof no.text === 'string' && spec.type === 'wordmark') next = change(next, { name: no.text });
    return next;
  }

  // ---------- variants: horizontal, stacked, compact icon ----------
  function variants(spec, doc) {
    const pal = palette(spec), markLayers = doc.layers.filter((l) => l.role !== 'name' && !l.hidden), nameL = doc.layers.find((l) => l.key === 'name');
    const mb = bboxOf(markLayers.filter((l) => !(l.cut && l.cutOnly)).length ? markLayers : doc.layers);
    const out = {};
    const square = Math.max(mb.w, mb.h), from = { x: mb.x + mb.w / 2 - square / 2, y: mb.y + mb.h / 2 - square / 2, w: square, h: square };
    const name = (x, y, w, h, align) => { const n = nameLayer(spec, pal, x, y, w, h, align); if (nameL) Object.assign(n, { text: nameL.text, font: nameL.font, weight: nameL.weight, color: nameL.color, ls: nameL.ls * (h / (nameL.h || h)) }); return S.fit(n, 10); };
    if (spec.type === 'wordmark') {
      const mono = build({ ...spec, type: 'lettermark', construction: 'enclosed', frame: guidance(spec).frames.find((f) => FRAMES[f]?.use.includes('enclosed')) || 'circle', overrides: {}, extras: [] });
      out.icon = { w: SIZE, h: SIZE, bg: null, name: 'Compact icon', layers: mono.layers };
      out.horizontal = { ...doc, name: 'Horizontal' };
      out.stacked = { w: 1000, h: 1000, bg: null, name: 'Stacked', layers: [...S.place(mono.layers, { x: 0, y: 0, w: SIZE, h: SIZE }, { x: 300, y: 120, w: 400, h: 400 }), ...S.place(doc.layers, { x: 0, y: 0, w: doc.w, h: doc.h }, { x: 80, y: 560, w: 840, h: 252 })] };
      return out;
    }
    out.icon = { w: SIZE, h: SIZE, bg: null, name: 'Compact icon', layers: S.place(markLayers, from, { x: 72, y: 72, w: 456, h: 456 }) };
    out.horizontal = { w: 1500, h: 500, bg: null, name: 'Horizontal', layers: [...S.place(markLayers, from, { x: 60, y: 60, w: 380, h: 380 }), name(480, 175, 960, 150, 'left')] };
    out.stacked = { w: 1000, h: 1000, bg: null, name: 'Stacked', layers: [...S.place(markLayers, from, { x: 240, y: 90, w: 520, h: 520 }), name(80, 680, 840, 150, 'center')] };
    return out;
  }

  // ---------- quality checks (headless estimates; the UI adds pixel checks) ----------
  function checks(spec, doc) {
    const pal = palette(spec), res = [], letters = doc.layers.filter((l) => (l.role === 'letters' || l.key === 'name') && !l.hidden);
    const frame = doc.layers.find((l) => l.key === 'frame' && !l.hidden), filled = frame && frame.fill;
    for (const l of letters.filter((x) => !x.cutOnly)) {
      const fg = l.type === 'text' ? l.color : l.stroke || l.fill, behind = filled && l.role === 'letters' ? frame.fill : pal.background;
      if (!S.isHex(fg) || !S.isHex(behind)) continue;
      const c = contrast(fg, behind);
      res.push({ id: 'contrast-' + l.key, label: `Contrast — ${l.name}`, value: c.toFixed(1) + ':1', status: c >= 4.5 ? 'pass' : c >= 3 ? 'pass' : c >= 2 ? 'warn' : 'fail' });
    }
    const b = bboxOf(doc.layers), mx = Math.min(b.x, doc.w - b.x - b.w) / doc.w, my = Math.min(b.y, doc.h - b.y - b.h) / doc.h, margin = Math.min(mx, my);
    res.push({ id: 'clear-space', label: 'Clear space around the mark', value: Math.round(margin * 100) + '%', status: margin >= 0.06 ? 'pass' : margin >= 0.03 ? 'warn' : 'fail' });
    const cx = (b.x + b.w / 2) / doc.w - 0.5, cy = (b.y + b.h / 2) / doc.h - 0.5, off = Math.hypot(cx, cy);
    res.push({ id: 'balance', label: 'Optical balance (centre of the mark)', value: (off * 100).toFixed(1) + '% off centre', status: off <= 0.04 ? 'pass' : off <= 0.08 ? 'warn' : 'fail' });
    const n = letterCount(deriveLetters(spec.name, spec.letters));
    for (const px of [16, 32]) {
      const k = px / Math.max(doc.w, doc.h);
      const minText = Math.min(...letters.filter((l) => l.type === 'text').map((l) => l.size * 0.72 * k), Infinity);
      const strokes = doc.layers.filter((l) => !l.hidden && l.sw && !l.cutOnly).map((l) => l.sw * k);
      const minStroke = strokes.length ? Math.min(...strokes) : Infinity;
      const ok = (minText === Infinity || minText >= (px === 16 ? 3.5 : 6)) && minStroke >= (px === 16 ? 0.5 : 0.75) && (spec.type !== 'wordmark' || px > 16);
      res.push({ id: 'legible-' + px, label: `Legible at ${px} px`, value: `${minText === Infinity ? '—' : minText.toFixed(1) + ' px letters'}${minStroke === Infinity ? '' : ', ' + minStroke.toFixed(2) + ' px strokes'}`, status: ok ? 'pass' : spec.type === 'wordmark' && px === 16 ? 'warn' : n > 3 ? 'warn' : 'warn' });
    }
    const card = 96 / Math.max(doc.w, doc.h); // ~1 inch wide on a business card at 96 dpi
    const cardText = Math.min(...letters.filter((l) => l.type === 'text').map((l) => l.size * card * 0.75), Infinity);
    res.push({ id: 'business-card', label: 'Legible on a business card (1 in wide)', value: cardText === Infinity ? 'vector letters' : cardText.toFixed(1) + ' pt', status: cardText === Infinity || cardText >= 6 ? 'pass' : 'warn' });
    return res;
  }

  // ---------- concepts & batches ----------
  const sig = (s) => [s.type, s.construction, s.frame, s.style, s.typography, s.palette, s.treatment || '', s.symbol || '', s.directionForm || '', s.formVariation ?? '',s.edges||'original',s.refined?'refined':'',validCustomPalette(s.customPalette)?Object.values(s.customPalette).join(','):''].join('|');
  function candidates(input) {
    const g = guidance(input), base = { name: input.name, letters: input.letters, industry: input.industry, keywords: input.keywords, edges: input.edges || 'original', seed: input.seed || 0 };
    const type = input.type || 'lettermark', out = [];
    if(input.refined)base.refined=true;
    if(validCustomPalette(input.customPalette))base.customPalette={...input.customPalette};
    const chosenStyle=STYLE_NAMES.includes(input.style)?input.style:null, styles = chosenStyle?[chosenStyle]:[g.style,...STYLE_NAMES.filter(s=>s!==g.style)];
    const validTypos=['sans','serif','mono'], chosenTypo=validTypos.includes(input.typography)?input.typography:null, styleDefault=['Premium','Vintage','Editorial'].includes(chosenStyle)?'serif':g.typography;
    const typos = chosenTypo?[chosenTypo]:[styleDefault,...validTypos.filter(t=>t!==styleDefault)];
    const pals = (input.palette!==''&&input.palette!=null&&PALETTES[+input.palette]) ? [+input.palette] : [...g.palettes, ...PALETTES.map((_, i) => i).filter((i) => !g.palettes.includes(i))];
    if (['lettermark', 'monogram', 'combination'].includes(type)) {
      let cons = constructionsFor({ ...base, type });
      if (input.construction && cons.includes(input.construction)) cons = [input.construction];
      else if(type==='monogram') {const lead=chosenStyle==='Vintage'?['interlock','enclosed','integrated','negative']:['interlock','integrated','custom','negative'];cons=[...lead.filter(x=>cons.includes(x)),...cons.filter(x=>!lead.includes(x))];}
      else if (cons.includes('integrated') && cons.includes('negative')) cons = ['enclosed', 'integrated', 'negative', ...cons.filter((c) => !['enclosed', 'integrated', 'negative'].includes(c))];
      for (const c of cons) {
        let frames = framesFor(c);
        if (c === 'integrated' && g.folded) frames = ['folded', ...frames.filter((f) => f !== 'folded')];
        else frames = [...g.frames.filter((f) => frames.includes(f)), ...frames.filter((f) => !g.frames.includes(f))];
        const preferred=chosenStyle==='Vintage'?['ring','pill-badge','circle','shield','folded']:chosenStyle==='Premium'?['none','ring','corner-bracket','arch']:chosenStyle==='Editorial'?['none','corner-bracket','bars','interwoven','offset-frame']:chosenStyle==='Geometric'?['hexagon','modular-blocks','bars']:['none'];
        frames=[...preferred.filter(f=>frames.includes(f)),...frames.filter(f=>!preferred.includes(f))];
        if (input.frame && frames.includes(input.frame)) frames = [input.frame, ...frames.filter((f) => f !== input.frame)];
        const formCount=c==='interlock'?6:c==='letter-icon'||(input.refined&&c==='modular')?3:['integrated','custom','modular'].includes(c)?2:1;
        frames.forEach((f,fi)=>styles.forEach((st,si)=>Array.from({length:formCount},(_,form)=>form).forEach(form=>out.push({...base,type,construction:c,frame:f,style:st,typography:typos[(fi+(si?si:0))%typos.length],palette:pals[(fi+si)%pals.length],...(formCount>1?{formVariation:form}:{}),score:fi+si*2+form*(c==='interlock'?.42:1.8)}))));
      }
    } else if (type === 'wordmark') {
      const lead=chosenStyle==='Vintage'?['underline','double-rule','accent']:chosenStyle==='Editorial'?['double-rule','clean','end-mark']:chosenStyle==='Premium'?['clean','end-mark','double-rule']:[];
      [...lead,...Object.keys(WORDMARK).filter(t=>!lead.includes(t))].forEach((t, ti) => styles.forEach((st, si) => typos.forEach((ty, yi) => out.push({ ...base, type, treatment: t, style: st, typography: ty, palette: pals[(ti + si) % pals.length], score: ti + si * 2 + yi }))));
    } else if (MARK_CHOICES[type] || type === 'symbol') {
      const choices = MARK_CHOICES[type] || [...new Set([g.icon,'mountain','sparkle','cup','leaf','bolt','book','shield','cloud'])].filter(Boolean);
      const offset = (base.seed % choices.length + choices.length) % choices.length;
      choices.slice(offset).concat(choices.slice(0,offset)).forEach((t,i) => styles.forEach((st,si) => (MARK_CHOICES[type]?[0,1]:[0]).forEach(form =>
        out.push({ ...base, type, treatment:t, ...(type==='symbol'?{symbol:'icon',icon:t}:{formVariation:form}), style:st, typography:typos[si%typos.length], palette:pals[(i+si)%pals.length], score:i+si*2+form*2 }))));
    } else {
      ['circle', 'shield', 'ring'].forEach((f, i) => styles.forEach((st, si) => [null, g.folded ? 'folded' : 'icon'].forEach((sy, yi) => out.push({ ...base, type, frame: f, symbol: sy, style: st, typography: typos[(i + yi) % typos.length], palette: pals[(i + si) % pals.length], score: i + si * 2 + yi }))));
    }
    return out.sort((a, b) => a.score - b.score);
  }
  // Three concepts that differ in construction/silhouette, typography and composition;
  // `exclude` holds signatures already shown, so regenerating gives new ones.
  function concepts(input, exclude = [], n = 3) {
    const seen=new Set(exclude),picked=[],raw=candidates(input);
    let all=raw;
    if(input.refined){
      const preferred=(x)=>{
        if(x.construction==='interlock')return ['none','ring'].includes(x.frame)?0:5;
        if(x.construction==='modular'||x.construction==='custom')return x.frame==='none'?0:5;
        if(x.construction==='enclosed'||x.construction==='negative')return ['shield','arch','circle','keystone','negative-space','pill-badge'].includes(x.frame)?0:5;
        if(x.type==='wordmark')return ['clean','double-rule','end-mark'].includes(x.treatment)?0:5;
        return 0;
      };
      const refineScore=x=>{
        if(x.construction==='interlock'){
          const forms=[0,2,4,1,3,5], initial=x.style==='Vintage'?'ring':'none';
          return (x.frame===initial?0:1.8)+forms.indexOf(x.formVariation)*.42+(x.score||0)*.10;
        }
        if(x.construction==='modular'||x.construction==='custom')return (x.frame==='none'?0:3)+Math.max(0,x.formVariation||0)*.55+(x.score||0)*.13;
        return x.score||0;
      };
      all=[...raw].sort((a,b)=>preferred(a)-preferred(b)||refineScore(a)-refineScore(b));
    }
    const shape = s => [s.construction,s.frame,s.formVariation??'',s.treatment,s.symbol].join('|');
    const keep=c=>{picked.push(c);seen.add(sig(c));};
    // Without a locked construction, prioritize distinct structures. When locked, vary real geometry instead of silently dropping the lock.
    const byFamily=s=>s.construction || s.treatment || s.frame || s.symbol;
    const lead=[...new Set(all.map(byFamily))];
    if(input.refined&&input.construction==='interlock'){
      const primary=input.style==='Vintage'?'ring':'none';
      for(const [form,frame] of [[0,primary],[2,'none'],[4,'none']]){
        if(picked.length>=n)break;
        const c=all.find(x=>x.formVariation===form&&x.frame===frame&&!seen.has(sig(x)));if(c)keep(c);
      }
    }
    if(!input.construction){
      for(const k of lead){if(picked.length>=n)break;const c=all.find(x=>byFamily(x)===k&&!seen.has(sig(x))&&picked.every(p=>shape(p)!==shape(x)));if(c)keep(c);}
    }
    for(const pass of [0,1]){
      for(const c of all){
        if(picked.length>=n)break;
        if(seen.has(sig(c)))continue;
        if(!pass&&picked.some(p=>shape(p)===shape(c)))continue;
        keep(c);
      }
      if(picked.length>=n)break;
    }
    return picked.map((c) => { const { score, ...spec } = c; return { ...spec, overrides: {}, extras: [] }; });
  }
  // Batch of n distinct candidates; near-duplicates (same construction+frame+typography+palette family) are removed
  function batch(input, n = 20) {
    const out = [], seen = new Set(), near = new Set();
    for (const c of candidates(input)) {
      if (out.length >= n) break;
      const s = sig(c), nd = [c.construction || c.treatment || c.symbol, c.frame, c.typography, c.style].join('|');
      if (seen.has(s) || near.has(nd)) continue;
      seen.add(s); near.add(nd);
      const { score, ...spec } = c;
      out.push({ ...spec, overrides: {}, extras: [] });
    }
    // top up with palette/edge variations if the space is small
    let i = 0;
    while (out.length < n && i < 400) {
      const b = out[i % Math.max(out.length, 1)];
      if (!b) break;
      const v = { ...b, palette: (b.palette + 1 + Math.floor(i / out.length)) % PALETTES.length, edges: ['original', 'rounded', 'beveled', 'sharp'][Math.floor(i / out.length) % 4] };
      if (!seen.has(sig(v) + v.edges)) { seen.add(sig(v) + v.edges); out.push({ ...v, overrides: {}, extras: [] }); }
      i++;
    }
    return out.slice(0, n);
  }
  function describe(spec) {
    const parts = [TYPES[spec.type]];
    if (spec.construction) parts.push(CONSTRUCTIONS[spec.construction]);
    if (spec.type === 'wordmark') parts.push(WORDMARK[spec.treatment || 'clean']);
    if ((MARK_CHOICES[spec.type] || spec.type === 'symbol') && spec.treatment) parts.push(spec.treatment[0].toUpperCase() + spec.treatment.slice(1));
    else if (spec.symbol) parts.push(SYMBOLS[spec.symbol]);
    const f = INTEGRATED[spec.frame] || FRAMES[spec.frame]?.name;
    if (f && spec.frame !== 'none') parts.push(f);
    if(spec.construction==='interlock'&&Number.isInteger(spec.formVariation))parts.push(INTERLOCK_FORMS[spec.formVariation % INTERLOCK_FORMS.length].name);
    parts.push(spec.style, { sans: 'Sans-serif', serif: 'Serif', mono: 'Monospace' }[spec.typography] || 'Sans-serif', palette(spec).name);
    return parts.filter(Boolean).join(' · ');
  }
  function paletteJson(spec, doc) {
    const pal = palette(spec), find = (k) => doc.layers.find((l) => l.key === k && !l.hidden);
    const letters = find('letters') || find('glyph-0') || find('letter-0') || find('name');
    const frame = find('frame') || doc.layers.find((l) => l.role === 'symbol' && !l.hidden);
    const accent = doc.layers.find((l) => (l.role === 'accent' || /fold-tab|weave-bottom|bar-post|accent/.test(l.key)) && !l.hidden);
    const colorOf = (l) => l && (l.cutOnly ? 'transparent (cut-out)' : (l.type === 'text' ? l.color : (S.isHex(l.fill) ? l.fill : l.stroke)));
    const symbol = colorOf(frame) || pal.symbol;
    return { letter: colorOf(letters) || pal.ink, symbol, shape: symbol, accent: colorOf(accent) || pal.accent, background: pal.background };
  }

  S.logo = { SIZE, PALETTES, STYLES, STYLE_NAMES, FRAMES, REFERENCE_FRAMES, TYPES, CONSTRUCTIONS, INTEGRATED, WORDMARK, SYMBOLS, STROKE, BITMAP,
    deriveLetters, letterCount, palette, validCustomPalette, guidance, constructionsFor, typesFor, framesFor, build, baseDoc, diff, change, absorb, variants, checks, concepts, batch, candidates, customDirections, describe, sig, paletteJson, bboxOf };
})(typeof window !== 'undefined' ? window : globalThis);
