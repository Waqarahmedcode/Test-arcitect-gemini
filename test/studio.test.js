import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { inflateRawSync } from 'node:zlib';

for (const f of ['core', 'templates', 'pptx', 'prompts', 'html']) vm.runInThisContext(fs.readFileSync(new URL(`../public/studio/${f}.js`, import.meta.url), 'utf8'), { filename: f });
const S = globalThis.Studio;
const base = { brand: 'Brew & Co', headline: 'Coffee worth waking up for', description: 'Small-batch roasts delivered fresh.', cta: 'Shop beans', audience: 'Coffee lovers',
  email: 'hello@brew.example', scheme: 2, style: 'Editorial', entries: [{ title: 'Fresh beans', detail: 'Roasted weekly.' }, { title: 'Free delivery', detail: 'On every order.' }, { title: 'Expert support', detail: 'Brewing guides.' }] };

function unzip(bytes) {
  const out = {}, v = new DataView(bytes.buffer, bytes.byteOffset);
  let p = 0;
  while (v.getUint32(p, true) === 0x04034b50) {
    const size = v.getUint32(p + 18, true), n = v.getUint16(p + 26, true), x = v.getUint16(p + 28, true);
    const name = Buffer.from(bytes.subarray(p + 30, p + 30 + n)).toString();
    const data = bytes.subarray(p + 30 + n + x, p + 30 + n + x + size);
    out[name] = v.getUint16(p + 8, true) === 8 ? inflateRawSync(data) : Buffer.from(data);
    p += 30 + n + x + size;
  }
  return out;
}

test('every category and variant produces valid, finite, layered designs', () => {
  for (const cat of Object.keys(S.templates)) {
    S.variants(cat).forEach((_, v) => {
      const ds = S.designs({ ...base, category: cat, variant: v });
      assert.ok(ds.length >= 1, cat);
      for (const d of ds) {
        assert.ok(d.doc.layers.length > 0, `${cat}/${d.key} has layers`);
        for (const l of d.doc.layers) for (const k of ['x', 'y', 'w', 'h']) assert.ok(Number.isFinite(l[k]), `${cat}/${v}/${d.key}/${l.name}.${k}`);
        assert.match(S.svg(d.doc), /^<svg[\s\S]*<\/svg>$/);
      }
    });
  }
});

test('logos are built from the brand name', () => {
  const ds = S.designs({ ...base, category: 'logo', variant: 0 });
  const texts = ds[0].doc.layers.filter((l) => l.type === 'text').map((l) => l.text);
  assert.ok(texts.includes('BC'), 'monogram uses the initials');
  assert.ok(texts.some((t) => /Brew & Co/i.test(t)), 'wordmark uses the name');
  assert.equal(S.iconFor('Brew & Co coffee'), 'cup');
  const a = JSON.stringify(S.designs({ ...base, category: 'logo', variant: 1 })[0].doc.layers.map((l) => [l.type, l.fill]));
  const b = JSON.stringify(S.designs({ ...base, brand: 'Northwind Labs', category: 'logo', variant: 1 })[0].doc.layers.map((l) => [l.type, l.fill]));
  assert.notEqual(a, b, 'abstract marks differ per brand');
});

test('icon packs contain distinct icons and t-shirts include print files and mockups', () => {
  const icons = S.designs({ ...base, category: 'icons' }).filter((d) => d.folder);
  assert.equal(new Set(icons.map((d) => d.key)).size, icons.length);
  assert.equal(icons.length, 12);
  const keys = S.designs({ ...base, category: 'tshirt' }).map((d) => d.key);
  assert.deepEqual(keys, ['tshirt-print', 'tshirt-print-dark', 'tshirt-mockup', 'tshirt-dark-mockup', 'tshirt-chest-logo']);
  assert.equal(S.designs({ ...base, category: 'tshirt' })[0].doc.bg, null, 'print file is transparent');
});

test('PPTX keeps every layer as a separate native element', () => {
  const photo = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const d = S.designs({ ...base, category: 'social', variant: 2, photos: [{ src: photo, iw: 1, ih: 1 }] })[0].doc;
  const files = unzip(S.pptx(d));
  for (const part of ['[Content_Types].xml', 'ppt/presentation.xml', 'ppt/slides/slide1.xml', 'ppt/slideMasters/slideMaster1.xml', 'ppt/theme/theme1.xml', 'ppt/media/image1.png']) assert.ok(files[part], part);
  const slide = files['ppt/slides/slide1.xml'].toString();
  const count = (re) => (slide.match(re) || []).length;
  assert.equal(count(/<p:sp>/g) + count(/<p:pic>/g) + count(/<p:cxnSp>/g), d.layers.length);
  assert.equal(count(/txBox="1"/g), d.layers.filter((l) => l.type === 'text').length);
  assert.match(slide, /<a:t>Coffee worth waking up for<\/a:t>|<a:t>Coffee worth/);
  assert.match(files['ppt/presentation.xml'].toString(), /<p:sldSz cx="10287000" cy="10287000"\/>/);
});

test('landing HTML has the essential sections and prompts include a listing', () => {
  const html = S.landingHtml({ ...base, category: 'landing' });
  for (const id of ['features', 'about', 'pricing', 'faq', 'contact']) assert.match(html, new RegExp(`id="${id}"`));
  assert.match(html, /mailto:hello@brew\.example/);
  const p = S.prompts({ ...base, category: 'tshirt' });
  assert.ok(p.find((x) => x.title === 'T-shirt graphic'));
  const l = S.listing({ ...base, category: 'social' });
  assert.ok(l.title.length <= 140);
  assert.ok(l.tags.length <= 13 && l.tags.every((t) => t.length <= 20));
});
