import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

for (const f of ['core', 'paths', 'templates', 'logo', 'pptx']) vm.runInThisContext(fs.readFileSync(new URL(`../public/studio/${f}.js`, import.meta.url), 'utf8'), { filename: f });
const S = globalThis.Studio, Lg = S.logo;
const input = { name: 'TERRAFOLD', letters: 'TF', industry: 'Interior Design', keywords: 'folded paper, warm, architectural', type: 'lettermark' };

test('initials follow the rules and keep the exact spelling', () => {
  assert.equal(Lg.deriveLetters('TERRAFOLD'), 'T');
  assert.equal(Lg.deriveLetters('Terra Fold'), 'TF');
  assert.equal(Lg.deriveLetters('TERRAFOLD', 'tF'), 'tF');
  assert.equal(Lg.deriveLetters('AT'), 'AT');
  const c = Lg.concepts({ ...input, name: 'TerraFold', type: 'wordmark' })[0];
  assert.ok(S.svg(Lg.build(c)).includes('TerraFold'));
});

test('only fitting constructions are offered', () => {
  assert.ok(Lg.constructionsFor(input).includes('interlock'));
  assert.ok(!Lg.constructionsFor({ ...input, letters: 'T' }).includes('interlock'));
});

test('TERRAFOLD gives three genuinely different concepts incl. Enclosed, Integrated, Negative Space', () => {
  const cs = Lg.concepts(input);
  assert.equal(cs.length, 3);
  assert.deepEqual(cs.map((c) => c.construction).sort(), ['enclosed', 'integrated', 'negative']);
  assert.equal(new Set(cs.map((c) => c.frame)).size, 3);
  assert.equal(new Set(cs.map((c) => c.typography)).size, 3);
  const again = Lg.concepts(input, cs.map(Lg.sig));
  assert.ok(again.every((c) => !cs.some((o) => Lg.sig(o) === Lg.sig(c))), 'regeneration avoids shown concepts');
});

test('every type, construction and frame builds finite SVG and PPTX', () => {
  for (const t of Object.keys(Lg.TYPES)) for (const c of Lg.concepts({ ...input, type: t })) {
    const d = Lg.build(c);
    for (const l of d.layers) for (const k of ['x', 'y', 'w', 'h']) assert.ok(Number.isFinite(l[k]), `${t} ${l.key} ${k}`);
    assert.ok(S.svg(d).startsWith('<svg')); assert.ok(S.pptx(d).length > 1000);
  }
  for (const c of Object.keys(Lg.CONSTRUCTIONS)) for (const f of Lg.framesFor(c)) S.svg(Lg.build({ ...input, construction: c, frame: f, style: 'Bold', typography: 'serif', palette: 2, overrides: {}, extras: [] }));
  assert.equal(Lg.REFERENCE_FRAMES.length, 15);
});

test('negative space letters are real cut-outs (SVG mask, no letter fill)', () => {
  const c = Lg.concepts(input).find((x) => x.construction === 'negative'), d = Lg.build(c), svg = S.svg({ ...d, bg: null });
  assert.ok(/<mask /.test(svg) && /mask="url\(#/.test(svg));
  assert.ok(d.layers.find((l) => l.key === 'letters').cutOnly);
  assert.equal(Lg.paletteJson(c, d).letter, 'transparent (cut-out)');
});

test('letter change recomputes geometry but keeps palette; palette change keeps typography', () => {
  const c = Lg.concepts(input).find((x) => x.construction === 'integrated');
  let d = Lg.build(c);
  const moved = { ...d, layers: d.layers.map((l) => (l.key === 'letters' ? { ...l, x: l.x + 30, color: '#123456' } : l)) };
  let s = Lg.absorb(c, moved);
  assert.equal(s.overrides.letters.x, d.layers.find((l) => l.key === 'letters').x + 30);
  const at = Lg.change(s, { letters: 'AT' }), atDoc = Lg.build(at);
  assert.equal(atDoc.layers.find((l) => l.key === 'letters').text, 'AT');
  assert.equal(at.overrides.letters?.x, undefined, 'geometry recomputed for new letters');
  assert.equal(at.overrides.letters?.color, '#123456', 'colour edit kept');
  const pal = Lg.change(at, { palette: 3 }), palDoc = Lg.build(pal);
  assert.equal(pal.overrides.letters?.color, undefined, 'palette switch recolours everything');
  assert.equal(palDoc.layers.find((l) => l.key === 'letters').font, atDoc.layers.find((l) => l.key === 'letters').font);
  // text edit in the editor becomes the new initials
  const edited = { ...palDoc, layers: palDoc.layers.map((l) => (l.key === 'letters' ? { ...l, text: 'KM' } : l)) };
  assert.equal(Lg.absorb(pal, edited).letters, 'KM');
});

test('batch returns distinct candidates and palette.json has exact HEX', () => {
  const b = Lg.batch(input, 20);
  assert.equal(b.length, 20); assert.equal(new Set(b.map(Lg.sig)).size, 20);
  const c = Lg.concepts(input)[0], pj = Lg.paletteJson(c, Lg.build(c));
  for (const k of ['letter', 'symbol', 'accent', 'background']) assert.match(pj[k], /^#[0-9a-f]{6}$/i);
  const v = Lg.variants(c, Lg.build(c));
  assert.ok(v.horizontal.w > v.horizontal.h && v.stacked.h >= v.stacked.w * 0.6 && v.icon.w === v.icon.h);
  assert.ok(Lg.checks(c, Lg.build(c)).every((x) => x.status === 'pass'));
});

test('custom directions preserve exact name or initials and create different vector silhouettes',()=>{
 const plans=[
  {name:'Elbow',form:'open-corner',style:'Minimal',typography:'serif',ink:'#152a35',accent:'#ab253c'},
  {name:'Seal',form:'round-seal',style:'Editorial',typography:'sans',ink:'#152a35',accent:'#21755a'},
  {name:'Notch',form:'top-notch',style:'Bold',typography:'mono',ink:'#152a35',accent:'#a4266a'},
 ];
 for(const type of ['wordmark','lettermark']){
  const input={name:'Meridian Health',letters:'MH',type,industry:'Health design'};
  const p=Studio.logo.customDirections(input,plans),d=p.map(Studio.logo.build);
  assert.equal(p.length,3);assert.ok(p.every(x=>x.name===input.name&&x.letters===input.letters&&x.type===type));
  assert.equal(new Set(d.map(x=>Studio.svg(x))).size,3);
  assert.ok(d.every(x=>x.layers.some(y=>y.key.startsWith('dir-'))&&x.layers.every(y=>y.type!=='image')));
  assert.ok(d.every(x=>x.layers.some(y=>y.type==='text')));
 }
});

test('moving an AI accent then renaming keeps exact accent and layer stacking',()=>{
 const plan={name:'Corner',form:'open-corner',style:'Minimal',typography:'serif',ink:'#224433',accent:'#754423'};
 const [sp]=Studio.logo.customDirections({name:'Old name',type:'wordmark'},[plan]);
 let d=Studio.logo.build(sp);
 let accent=d.layers.find(x=>x.key==='dir-a'), word=d.layers.find(x=>x.key==='name');
 accent={...accent,x:accent.x+38};word={...word,text:'New name'};
 d.layers=[accent,...d.layers.filter(x=>x!==undefined&&x.key!=='dir-a'&&x.key!=='name'),word];
 const next=Studio.logo.absorb(sp,d),reopened=Studio.logo.build(JSON.parse(JSON.stringify(next)));
 assert.equal(next.name,'New name');
 assert.equal(reopened.layers.find(l=>l.key==='dir-a').x,accent.x);
 assert.equal(reopened.layers[0].key,'dir-a');
 assert.equal(reopened.layers.at(-1).key,'name');
});
