import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { inflateRawSync } from 'node:zlib';

for (const f of ['core', 'templates', 'apparel', 'planner', 'pptx', 'prompts', 'creative-briefs', 'html', 'ideas']) vm.runInThisContext(fs.readFileSync(new URL(`../public/studio/${f}.js`, import.meta.url), 'utf8'), { filename: f });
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
  const html = S.sitePages({ ...base, category: 'landing' }).map((p) => p.html).join('');
  for (const id of ['features', 'about', 'pricing', 'faq', 'contact']) assert.match(html, new RegExp(`id="${id}"`));
  assert.match(html, /mailto:hello@brew\.example/);
  const p = S.prompts({ ...base, category: 'tshirt' });
  assert.ok(p.find((x) => x.title === 'T-shirt graphic'));
  const l = S.listing({ ...base, category: 'social' });
  assert.ok(l.title.length <= 140);
  assert.ok(l.tags.length <= 13 && l.tags.every((t) => t.length <= 20));
});

test('new design ideas change direction, brief, palette and layout every click', () => {
  for (const f of ['ideas']) vm.runInThisContext(fs.readFileSync(new URL(`../public/studio/${f}.js`, import.meta.url), 'utf8'), { filename: f });
  let c = { ...base, category: 'social', variant: 0 };
  const seen = new Set();
  for (let i = 0; i < 6; i++) {
    const n = S.newIdea(c);
    assert.notEqual(n.prompt, c.prompt);
    assert.notEqual(n.variant, c.variant, 'layout changes on every click');
    assert.match(n.prompt, /^Visual direction: /);
    assert.match(n.prompt, /8K/);
    seen.add(n.direction);
    c = n;
  }
  assert.ok(seen.size >= 4, 'several different directions');
  const copy = S.newCopy(c);
  assert.notEqual(copy.headline, c.headline);
  assert.equal(copy.entries.length, 3);
});

test('websites have linked Home, About and Contact pages', () => {
  const pages = S.sitePages({ ...base, category: 'business' });
  assert.deepEqual(pages.map((p) => p.file), ['index.html', 'about.html', 'contact.html', 'privacy.html', 'terms.html']);
  for (const p of pages) {
    assert.match(p.html, /href="about\.html"/);
    assert.match(p.html, /href="contact\.html"/);
    assert.doesNotMatch(p.html, /sd-preview/, 'preview script is never in downloaded files');
  }
  assert.match(pages[1].html, /Our values/);
  assert.match(pages[2].html, /<form/);
  assert.match(S.previewScript(true), /contenteditable/);
});

test('3D icons add an extruded depth layer under gradient faces', () => {
  const flat = S.iconLayers('cup', 0, 0, 100, { main: '#123456', accent: '#ff0000', cut: '#ffffff' });
  const d3 = S.iconLayers3d('cup', 0, 0, 100, { main: '#123456', accent: '#ff0000', cut: '#ffffff' });
  assert.ok(d3.length > flat.length);
  assert.ok(d3.some((l) => l.fill && l.fill.type === 'linear'), 'gradient-lit faces');
  const ids = S.svg({ w: 10, h: 10, bg: null, layers: d3 }).match(/id="([^"]+)"/g);
  const ids2 = S.svg({ w: 10, h: 10, bg: null, layers: d3 }).match(/id="([^"]+)"/g);
  assert.notDeepEqual(ids, ids2, 'gradient ids are unique per rendered design');
});

test('illustrated quote variants differ in artwork, typography and layout', () => {
  const sig = (v) => { const d = S.designs({ ...base, category: 'quote', variant: v, headline: 'Adventure awaits' })[0].doc; return [d.layers.length, [...new Set(d.layers.filter((l) => l.type === 'text').map((l) => l.font))].join('+'), d.layers.map((l) => l.type[0]).join('').slice(0, 12)].join('|'); };
  const sigs = S.templates.quote.variants.map((_, v) => sig(v));
  assert.equal(new Set(sigs).size, sigs.length, 'every variant is visibly different');
  const q = S.designs({ ...base, category: 'quote', variant: 0 });
  assert.deepEqual(q.map((d) => d.key), ['quote-print', 'quote-print-dark', 'quote-poster', 'quote-post']);
  assert.equal(q[0].doc.bg, null, 'print file is transparent');
  assert.ok(q[0].doc.layers.filter((l) => l.type === 'poly').length > 10, 'vector illustration made of editable shapes');
  assert.ok(Object.keys(S.QUOTES).length >= 8, 'broad quote niches');
});

test('logo kit includes wordmark, lettermark and monogram styles; T-shirts include retro gym', () => {
  for (const name of ['Monogram', 'Wordmark', 'Lettermark', 'Script wordmark']) assert.ok(S.variants('logo').includes(name), name);
  assert.ok(S.variants('tshirt').includes('Retro gym'));
  const gym = S.designs({ ...base, category: 'tshirt', variant: S.variants('tshirt').indexOf('Retro gym') })[0].doc;
  assert.ok(gym.layers.some((l) => l.name === 'Gym name'));
});

test('planners are layered pages in Letter and A4', () => {
  for (let v = 0; v < 4; v++) {
    const ds = S.designs({ ...base, category: 'planner', variant: v });
    assert.deepEqual(ds.map((d) => [d.doc.w, d.doc.h]), [[1275, 1650], [1240, 1754]]);
    assert.ok(ds[0].doc.layers.length > 40);
  }
});

test('whole-design palette change keeps tints and leaves unrelated colours alone', () => {
  const from = S.PALETTES[0], to = S.PALETTES[7];
  const doc = { w: 10, h: 10, bg: from.l, layers: [{ id: 'a', type: 'rect', fill: from.p }, { id: 'b', type: 'text', color: from.d }, { id: 'c', type: 'rect', fill: '#ff00ff' }] };
  const out = S.recolor(doc, from, to);
  assert.equal(out.layers[0].fill, to.p);
  assert.equal(out.layers[1].color, to.d);
  assert.equal(out.layers[2].fill, '#ff00ff');
  assert.equal(out.bg, to.l);
});

test('catalog labels include platform, format, sizes with aspect ratio and included files', () => {
  const info = S.catalogInfo({ ...base, category: 'quote' });
  assert.match(info.platforms, /Etsy/);
  assert.ok(info.sizes.some((s) => s.includes('1500×1800 (5:6)')));
  assert.ok(info.files.includes('Print file (light shirts)'));
});

test('website comparison shows three layouts without rewriting prices, assets or copy',()=>{
  const c={category:'portfolio',brand:'Fixture Studio',headline:'Keep this headline',audience:'B2B',heroPrice:'PKR 5000',photos:[{src:'data:image/png;base64,QUJD'}]};
  const list=Studio.visualOptions(c,'Minimal landscape; leave room for headline');
  assert.equal(list.length,3);
  assert.equal(new Set(list.map(v=>v.config.variant)).size,3);
  assert.equal(new Set(list.map(v=>Studio.sitePages(v.config)[0].html)).size,3);
  assert.ok(list.every(v=>v.config.headline===c.headline&&v.config.heroPrice===c.heroPrice&&v.config.photos[0].src===c.photos[0].src));
  assert.ok(list.every(v=>v.config.format==='Landscape'&&v.config.style==='Minimal'&&v.config.prompt.includes('leave room for headline')));
  assert.equal(c.format,undefined);
});
test('visual categories get distinct native variants without a provider',()=>{
  for(const category of ['social','tshirt','logo','planner','mockup']){
    const list=Studio.visualOptions({brand:'Fixture Studio',category,headline:'Keep the name'});
    assert.ok(list.length>=2, category);
    assert.equal(new Set(list.map(v=>v.config.variant)).size,list.length, category);
  }
});

test('platform bundles differ by files and retain editable native text',()=>{
 const c={brand:'Demo studio',category:'social',headline:'A strong design',cta:'Learn more',description:'Preview the kit',audience:'Designers'};
 const paths=p=>Studio.designs({...c,socialPlatform:p}).map(x=>x.key);
 assert.deepEqual(paths('instagram'),['social-post','social-story','social-portrait','social-instagram-page-1','social-instagram-page-2','social-instagram-page-3']);
 assert.deepEqual(paths('linkedin'),['social-post','social-banner','social-linkedin-page-1','social-linkedin-page-2','social-linkedin-page-3']);
 assert.deepEqual(paths('facebook'),['social-post','social-story','social-banner']);
 assert.ok(Studio.designs({...c,socialPlatform:'instagram'}).every(x=>x.doc.layers.some(l=>l.type==='text')));
});
test('quote mood yields three different lines and next batch is distinct',()=>{
 const c={brand:'Demo studio',category:'quote'};
 const a=Studio.quoteOptions(c,'bold',0),b=Studio.quoteOptions(c,'bold',1);
 assert.equal(new Set([...a,...b].map(x=>x.config.headline)).size,6);
 assert.notEqual(a[0].config.headline,Studio.quoteOptions(c,'calm',0)[0].config.headline);
 assert.ok(Studio.designs(a[0].config).length);
});
test('website layouts change navigation and card geometry; order links are opt-in',()=>{
 const c={brand:'Demo studio',category:'business',headline:'Custom shop',entries:[{title:'Product',detail:'Description'}],products:[{name:'Test kit',price:'123 PKR'}],siteOrderMode:'whatsapp',siteWhatsApp:'+92 300 0000000'};
 const pages=[0,1,2].map(variant=>Studio.sitePages({...c,variant})[0].html);
 for(const [i,cls] of ['split','centered','catalog'].entries()){
  assert.ok(pages[i].includes('class="nav-'+cls+' '));
  assert.ok(pages[i].includes('products-'+cls+' '));
  assert.ok(pages[i].includes('123 PKR'));
  assert.ok(pages[i].includes('https://wa.me/923000000000?text='));
 }
 assert.equal(Studio.productDestination({siteOrderMode:'listing',siteListingUrl:'javascript:alert(1)'},'Kit').href,'contact.html');
 assert.equal(Studio.productDestination({siteOrderMode:'listing',siteListingUrl:'https://example.com/kit'},'Kit').href,'https://example.com/kit');
 assert.equal(Studio.productDestination({siteOrderMode:'whatsapp',siteWhatsApp:'abc123'},'Kit').href,'contact.html');
});

test('sector and mood affect actual text while native category is preserved',()=>{
 const c={brand:'Fixture Club',headline:'Fixture',audience:'Readers',description:'Fixture details',cta:'Learn more',category:'tshirt',quoteSector:'gym'};
 const gym=Studio.quoteOptions(c,'calm'),it=Studio.quoteOptions({...c,quoteSector:'it'},'calm');
 assert.equal(gym[0].config.category,'tshirt');
 assert.match(gym[0].config.headline,/rep/i);assert.match(it[0].config.headline,/code/i);
 assert.ok(gym[0].config.variant===6);
 assert.equal(Studio.quoteOptions({...c,category:'social',socialPlatform:'linkedin'},'bold')[0].config.socialPlatform,'linkedin');
 assert.notEqual(Studio.socialPrompt({...c,socialPlatform:'instagram'},0),Studio.socialPrompt({...c,socialPlatform:'instagram'},1));
 assert.match(Studio.socialPrompt({...c,socialPlatform:'instagram'},1),/3D render/);
});

test('structured AI social plans change composition, but render as editable native layers',()=>{
 const c={category:'social',socialPlatform:'instagram',brand:'Fixture',headline:'Keep my headline',audience:'Test',description:'Keep my body',cta:'Read more'};
 const fields={name:'Fixture',surface:'depth',style:'Bold',bg:'#f0f0ea',ink:'#131313',accent:'#5c2545'};
 const options=['split-studio','stacked-cover','typographic-frame'].map(layout=>Studio.designs({...c,aiSocialPlan:{...fields,layout}}));
 assert.equal(options.length,3);
 const first=options.map(v=>v[0].doc);
 assert.equal(new Set(first.map(d=>Studio.svg(d))).size,3);
 assert.ok(first.every(d=>Number.isFinite(d.w)&&d.layers.some(x=>x.type==='text'&&String(x.text).toLowerCase().includes('keep my headline'))));
 assert.equal(new Set(first.map(d=>{const l=d.layers.find(x=>x.name==='Headline');return [l.x,l.y,l.w].join(',')})).size,3);
 for(const files of options)assert.ok(files.every(f=>f.doc.layers.every(l=>!(['x','y','w','h'].some(k=>typeof l[k]==='number'&&!Number.isFinite(l[k]))))));
});

test('carousel third page retains its own headline and body across all native layouts',()=>{
 const c={category:'social',brand:'Fixture',headline:'Cover headline',description:'Cover body',cta:'Open',audience:'Readers',entries:[{title:'First panel title',detail:'First panel body'},{title:'Second panel title',detail:'Second panel body'}]};
 for(const platform of ['instagram','linkedin'])for(let variant=0;variant<6;variant++){
  const f=Studio.designs({...c,socialPlatform:platform,variant}).find(x=>x.key.endsWith('-page-3'));
  const joined=f.doc.layers.filter(x=>x.type==='text').map(x=>String(x.text).toLowerCase()).join('|');
  assert.match(joined,/second panel title/);
  assert.match(joined,/second panel body/);
 }
});

test('website families vary hero structure and share a supplied logo across all pages',()=>{
 const c={category:'business',brand:'Fixture brand',headline:'Real product',description:'Private fixture',cta:'Read more',siteLogo:{src:'data:image/png;base64,QUJD'},photos:[{src:'data:image/png;base64,REVG'}],products:[{name:'Desk kit',price:'500 PKR',photo:{src:'data:image/png;base64,R0hJ'}}]};
 const families=[0,1,2].map(variant=>Studio.sitePages({...c,variant}));
 for(const page of families.flat())assert.equal([...page.html.matchAll(/<img class="brand-logo"/g)].length,2);
 const home=families.map(f=>f[0].html);
 for(const [x,name] of ['split','editorial','catalog'].entries()){
  assert.match(home[x],new RegExp('hero hero-'+name));
  assert.match(home[x],/500 PKR/);
  assert.match(home[x],/R0hJ/);
 }
 const section=x=>x.slice(x.indexOf('<header class="wrap hero'),x.indexOf('</header>'));
 assert.ok(section(home[1]).indexOf('hero-media')<section(home[1]).indexOf('<h1>'));
 assert.ok(section(home[0]).indexOf('hero-media')>section(home[0]).indexOf('<h1>'));
 assert.match(section(home[2]),/catalog-product/);
 const noLogo=Studio.sitePages({...c,siteLogo:{src:'javascript:alert(1)'}})[0].html;
 assert.ok(!noLogo.includes('javascript:alert(1)'));
});

test('custom FAQs are escaped and empty rows stay unlisted in all website families',()=>{
 const c={category:'business',brand:'Fixture',headline:'Shop',siteFaqs:[{q:'What is new?',a:'The <new> kit.'},{q:'Incomplete question'}]};
 for(let v=0;v<3;v++){const one=Studio.sitePages({...c,variant:v})[0].html;assert.match(one,/What is new\?/);assert.match(one,/The &lt;new&gt; kit/);assert.doesNotMatch(one,/Incomplete question/);}
 assert.doesNotMatch(Studio.sitePages({...c,siteFaqs:[]})[0].html,/<section id="faq"/);
});
test('commerce is business-only, values stay numeric, and executable cart computes the subtotal',()=>{
 const c={category:'business',brand:'Fixture',headline:'Shop',siteCommerce:'yes',siteCurrency:'PKR',siteWhatsApp:'+92 300 0000000',products:[{name:'Sample kit',price:'1250.50',description:'Exact user description'},{name:'No price',price:''}]};
 assert.deepEqual(Studio.checkoutProducts(c),[{id:0,name:'Sample kit',price:125050}]);
 const pages=Studio.sitePages(c);
 assert.deepEqual(pages.map(x=>x.file),['index.html','about.html','contact.html','cart.html','checkout.html','privacy.html','terms.html']);
 assert.equal(Studio.sitePages({...c,category:'portfolio'}).length,5);
 assert.match(pages[0].html,/Add to cart/);assert.match(pages[0].html,/Exact user description/);
 assert.match(pages[4].html,/No online payment is collected/);
 const dom=()=>({dataset:{},children:[],append(...n){this.children.push(...n)},replaceChildren(){this.children=[]}});
 function run(html,fragment,search='',hash='') {
  const script=html.match(/<script id="sd-cart">([\s\S]*?)<\/script>/)[1], total=dom(), cart=dom(), order=dom(), link=dom(), next=dom(), nodes={cartTotal:total,cartRows:cart}, handlers={};
  let href='about.html#story';const normal={hasAttribute:()=>false,getAttribute:()=>href,setAttribute:(k,v)=>{href=v;}};
  const document={body:{dataset:{cartFragment:fragment}},getElementById:id=>nodes[id],createElement:dom,querySelector:q=>q==='[data-cart-order]'?order:q==='[data-cart-next]'?next:null,querySelectorAll:q=>q==='[data-cart-link]'?[link]:q==='a[href]'?[normal]:[],addEventListener:(k,f)=>{handlers[k]=f;}};
  const window={};window.parent=window;
  vm.runInNewContext(script,{document,URLSearchParams,location:{hash,search},window,history:{replaceState(){}},parent:window});
  return {total,link,order,next,normal,click:key=>handlers.click({target:{closest:()=>({dataset:{cartAdd:String(key)}})}})};
 }
 const home=run(pages[0].html,'');home.click(0);home.click(0);assert.equal(home.link.href,'cart.html#cart-0.2');
 const viaAbout=new URL(home.normal.getAttribute(),'https://example.com/index.html');assert.equal(viaAbout.hash,'#story');const about=run(pages[1].html,'',viaAbout.search,viaAbout.hash);assert.equal(about.link.href,'cart.html#cart-0.2');
 const cart=run(pages[3].html,'#cart-0.2');assert.equal(cart.total.textContent,'PKR 2501');assert.equal(cart.next.href,'checkout.html#cart-0.2');
 const final=run(pages[4].html,'#cart-0.2,1.4');assert.equal(final.total.textContent,'PKR 2501');assert.match(final.order.href,/^https:\/\/wa.me\/923000000000\?/);
 const malicious=Studio.sitePages({...c,products:[{name:'</script><p>fixture',price:'15'}]})[0].html;
 assert.doesNotMatch(malicious,/<\/script><p>fixture/);
});

test('business market mode separates meetings and commerce, with optional visuals',()=>{
 const p={...base,category:'business',siteCommerce:'yes',siteBooking:'https://example.com/calendar',siteHeroMode:'none',siteAboutMode:'none',products:[{name:'Special beans',price:'1250.50'}]};
 const a=S.sitePages({...p,siteMarket:'b2b'});
 assert.equal(a.length,5);
 assert.match(a[0].html,/href="https:\/\/example.com\/calendar">Book a meeting/);
 assert.match(a[0].html,/Professional services/);
 assert.doesNotMatch(a[0].html,/<div class="hero-media">|Special beans|data-cart-add/);
 assert.doesNotMatch(a[1].html,/<div class="media">/);
 assert.doesNotMatch(S.sitePages({...p,siteBooking:'javascript:alert(1)',siteMarket:'b2b'})[0].html,/javascript:alert/);
 const b=S.sitePages({...p,siteMarket:'b2c',siteProductStyle:'slides',siteOrderStyle:'offer-first'});
 assert.equal(b.length,7);
 assert.match(b[0].html,/site-display-slides.*Special beans.*1250\.50/);
 assert.doesNotMatch(b[0].html,/<div class="pimg">/);
 assert.ok(b[0].html.indexOf('id="shop"')<b[0].html.indexOf('id="features"'));
 assert.equal(S.sitePages({...p,category:'portfolio',siteMarket:'b2c'}).length,5);
});

test('full private preview uses edited page files, confines frames and keeps the cart while navigating',()=>{
 const photos=[{src:'data:image/png;base64,WA=='}], c={...base,category:'business',siteMarket:'b2c',siteCommerce:'yes',photos};
 const files=S.sitePages(c).map(p=>({name:p.file,content:p.html}));
 files[1].content=files[1].content.replace('Our values','Edited business values');
 const doc=S.fullSitePreview(files,'about.html','#cart-0.2');
 const s=doc.match(/<script>([\s\S]+)<\/script>/)[1];
 let listener;
 const f={contentWindow:{}},size={addEventListener(){}};
 vm.runInNewContext(s,{document:{getElementById:id=>id==='page'?f:size},window:{addEventListener:(key,fn)=>{listener=fn}}});
 assert.match(doc,/sandbox="allow-scripts"/);
 assert.match(f.srcdoc,/Edited business values/);
 assert.match(f.srcdoc,/data-cart-fragment="#cart-0.2"/);
 assert.match(f.srcdoc,/class="on" aria-current="page">About/);
 listener({source:{},data:{sd:1,type:'nav',page:'cart.html'}});
 assert.match(f.srcdoc,/Edited business values/);
 listener({source:f.contentWindow,data:{sd:1,type:'nav',page:'cart.html'}});
 assert.match(f.srcdoc,/aria-current="page">Cart/);
 listener({source:f.contentWindow,data:{sd:1,type:'cartHash',hash:'#cart-0.3'}});
 listener({source:f.contentWindow,data:{sd:1,type:'nav',page:'index.html',hash:'#shop'}});
 assert.match(f.srcdoc,/data-cart-fragment="#cart-0.3" data-preview-anchor="shop"/);
 assert.doesNotMatch(f.srcdoc,/Edited business values/);
});
test('portfolio showcase has artwork, a relaxed hero frame and only provided social links',()=>{
 const html=S.sitePages({...base,category:'portfolio',sitePortfolio:'showcase',siteHeroFrame:'abstract',siteGallery:[{src:'data:image/png;base64,WA==',label:'My artwork'}],siteInstagram:'https://www.instagram.com/example/',siteLinkedIn:'javascript:alert(1)',siteCommerce:'yes'})[0].html;
 assert.match(html,/hero-frame-abstract/);assert.match(html,/Product showcase/);assert.match(html,/alt="My artwork"/);assert.match(html,/aria-label="Instagram"/);assert.doesNotMatch(html,/javascript:alert|id="shop"|data-cart-add|Signature Kit/);
});

test('compact website header and optional hamburger preserve independent visits and hide empty footer fields',()=>{
 const baseSite={...base,category:'business',siteMarket:'b2c',siteHeroText:'overlay',photos:[{src:'data:image/png;base64,WA=='}],siteNavMode:'hamburger',siteFooterText:'A private demo tagline',siteCardSize:'compact',siteSocial:[{platform:'github',url:'https://github.com/example'},{platform:'custom',url:'javascript:alert(1)'},{platform:'linkedin',url:''}],siteTestimonial:'Real fixture quote',siteTestimonialBy:'Fixture person'};
 const pages=S.sitePages(baseSite);
 for(const {html} of pages){
  assert.match(html,/site-nav-hamburger/);assert.match(html,/<details class="site-drawer">/);
  assert.match(html,/A private demo tagline/);assert.match(html,/aria-label="GitHub"/);assert.doesNotMatch(html,/javascript:alert|aria-label="LinkedIn"/);
 }
 assert.match(pages[0].html,/<header class="wrap hero hero-overlay"/);assert.match(pages[0].html,/Real fixture quote/);
 assert.doesNotMatch(S.sitePages({...baseSite,siteTestimonial:'',siteFooterText:'',siteSocial:[]})[0].html,/<section class="quotes"|<div class="social-links"|<p class="site-footer-note"/);
});
test('creative prompts distinguish art treatment, platform and editable logo layers',()=>{
 const c={...base,category:'portfolio',sitePortfolio:'personal',socialPlatform:'linkedin'};
 assert.match(S.editorialImageBrief(c,'hero','cinematic'),/Cinematic editorial photography/);
 assert.match(S.editorialImageBrief(c,'hero','cinematic'),/not a fictional headshot/);
 assert.match(S.editorialImageBrief(c,'social','sculptural'),/LinkedIn document carousel/);
 assert.match(S.editorialImageBrief(c,'social','sculptural'),/3D editorial render/);
 assert.match(S.editorialImageBrief(c,'logo'),/Keep the native lettering and shape layers separate/);
});

test('footer includes local editable drafts, HTTPS overrides and an explicit WhatsApp opt-in',()=>{
 const c={...base,category:'business',siteWhatsApp:'+92 300 1234567'};
 const a=S.sitePages(c);
 assert.match(a[0].html,/href="privacy.html">Privacy/);
 assert.match(a[0].html,/href="terms.html">Terms/);
 assert.doesNotMatch(a[0].html,/wa.me\/923001234567|aria-label="Social profiles"/);
 assert.match(a.find(p=>p.file==='privacy.html').html,/Template draft/);
 const b=S.sitePages({...c,sitePrivacyUrl:'https://example.com/privacy',siteFooterWhatsapp:'show'});
 assert.equal(b.some(p=>p.file==='privacy.html'),false);
 assert.match(b[0].html,/href="https:\/\/example.com\/privacy">Privacy/);
 assert.match(b[0].html,/href="https:\/\/wa.me\/923001234567"/);
 assert.doesNotMatch(S.sitePages({...c,siteLegalDrafts:'hide'})[0].html,/href="privacy.html"/);
});
