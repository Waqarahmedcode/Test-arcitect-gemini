import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const ctx=vm.createContext({URL,URLSearchParams,atob,Uint8Array});
for(const f of ['core','html','marketplace-kit'])vm.runInContext(fs.readFileSync(new URL('../public/studio/'+f+'.js',import.meta.url),'utf8'),ctx);
const kit=ctx.SDMarketplace, studio=ctx.Studio;
const config={brand:'Prototype Studio',headline:'A stronger first impression',description:'A trusted service.',category:'business',scheme:0,variant:0,siteLegalDrafts:'hide',sitePrivacyUrl:'https://example.com/docs',siteOrderMode:'contact',siteCommerce:'',price:'unset',edits:{example:'keep'}};
const names=c=>Array.from(kit.exactPages(c),x=>x.file);
test('website presets export exactly the pages claimed; source config and price are unchanged',()=>{
 for(const [id,count] of [['service',3],['corporate',3],['store',5],['specialty',5],['store-policies',7],['personal',3],['portfolio',3],['landing',3]]){
   const c=kit.configuration(config,id,'sea-sun','curved');
   const pages=studio.sitePages(c),names0=names(c);
   assert.equal(names0.length,count,id);
   assert.equal(names0.join('|'),Array.from(pages,x=>x.file).join('|'));
   assert.ok(kit.copy(c,'Etsy','ready').pages.includes(count+' HTML files:'));
   for(const f of names0)assert.ok(kit.copy(c,'Etsy','custom').pages.includes(f));
   assert.match(pages[0].html,/#0e6457/); assert.match(pages[0].html,/32px 5px 32px 5px/);
 }
 assert.equal(config.price,'unset');assert.equal(config.sitePrivacyUrl,'https://example.com/docs');
 assert.equal(kit.configuration(config,'current','current','current').edits.example,'keep');
});
test('niche layouts change structure, not merely one palette',()=>{
 const html=id=>studio.sitePages(kit.configuration(config,id,'standard','current'))[0].html;
 assert.match(html('service'),/hero-split/); assert.match(html('corporate'),/hero-editorial/);
 assert.match(html('store'),/hero-catalog/); assert.match(html('specialty'),/site-display-feature-first/);
 assert.match(html('portfolio'),/id="features" class="work-gallery"/);
 assert.doesNotMatch(html('landing'),/id="shop"|id="pricing"/);
});
test('seller buttons accept only a marketplace’s designated HTTPS URLs without credentials or parameters carrying secrets',()=>{
 assert.equal(kit.verifiedSellerUrl('Etsy','https://www.etsy.com/your/shops/store/tools/listings/12'),'https://www.etsy.com/your/shops/store/tools/listings/12');
 for(const url of ['https://etsy.com.evil.test/listing/1','http://www.etsy.com/listing/1','https://login:pw@etsy.com/','https://etsy.com/?%74oken=123','https://etsy.com/#access_token=123','https://etsy.com:444/testing','https://fiverr.com/a','javascript:alert(1)'])assert.equal(kit.verifiedSellerUrl('Etsy',url),'',url);
 assert.equal(kit.verifiedSellerUrl('Gumroad','https://app.gumroad.com/products/11/edit'),'https://app.gumroad.com/products/11/edit');
});
test('only public-domain or confirmable source assets expose individual download decisions',()=>{
 const img=(n)=>'data:image/png;base64,'+n;
 const a=kit.assets({photos:[{src:img('AAAA'),assetOrigin:'openverse',assetLicense:'CC0',credit:'Photo A'},{src:img('BBBB'),assetOrigin:'upload'}],products:[{photo:{src:img('CCCC'),credit:'An unlabelled asset'}}]});
 assert.equal(Array.from(a,x=>x.rights).join('|'),'public-domain|confirm-rights|not-cleared');
});
