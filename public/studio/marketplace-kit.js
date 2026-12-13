/* Seller preparation. Local functions only; no marketplace actions or fees. */
(function(root){
'use strict';
const utility=new Set(['privacy.html','terms.html','cart.html','checkout.html']);
const sellerHosts=Object.freeze({Etsy:['etsy.com','www.etsy.com','seller.etsy.com'],ThemeForest:['themeforest.net','www.themeforest.net','author.envato.com','elements.envato.com','account.envato.com'], 'Creative Market':['creativemarket.com','www.creativemarket.com'],Gumroad:['gumroad.com','www.gumroad.com','app.gumroad.com'],Payhip:['payhip.com','www.payhip.com','app.payhip.com'],Fiverr:['fiverr.com','www.fiverr.com','seller.fiverr.com','pro.fiverr.com']});
const webCats=new Set(['business','portfolio','landing']);
const presets=Object.freeze([
 {id:'current',title:'Current project'},
 {id:'service',title:'Business services',settings:{category:'business',siteMarket:'b2b',siteCommerce:'',siteLegalDrafts:'hide',variant:0},freshLinks:true},
 {id:'corporate',title:'Corporate agency · story first',settings:{category:'business',siteMarket:'b2b',siteCommerce:'',siteLegalDrafts:'hide',variant:1,siteOrderStyle:'story-first',siteMotif:'square'},freshLinks:true},
 {id:'store',title:'Catalogue + order summary',settings:{category:'business',siteMarket:'b2c',siteCommerce:'yes',siteLegalDrafts:'hide',variant:2},freshLinks:true},
 {id:'specialty',title:'Specialty retail · featured first',settings:{category:'business',siteMarket:'b2c',siteCommerce:'yes',siteLegalDrafts:'hide',variant:1,siteProductStyle:'feature-first',siteOrderStyle:'offer-first',siteMotif:'soft'},freshLinks:true},
 {id:'store-policies',title:'Catalogue + order summary + policy drafts',settings:{category:'business',siteMarket:'b2c',siteCommerce:'yes',siteLegalDrafts:'show',variant:2},freshLinks:true},
 {id:'personal',title:'Personal portfolio · split intro',settings:{category:'portfolio',sitePortfolio:'personal',siteCommerce:'',siteLegalDrafts:'hide',variant:0,siteOrderStyle:'story-first'},freshLinks:true},
 {id:'portfolio',title:'Creative portfolio · full image gallery',settings:{category:'portfolio',sitePortfolio:'gallery',siteCommerce:'',siteLegalDrafts:'hide',variant:1},freshLinks:true},
 {id:'landing',title:'Lead generation · focused landing',settings:{category:'landing',siteMarket:'',siteCommerce:'',siteLegalDrafts:'hide',variant:0,siteKitNiche:'lead',siteDetails:'',siteOrderStyle:'faq-first'},freshLinks:true}
]);
const benchmarks=Object.freeze([['Porto · services and page hierarchy','https://www.okler.net/previews/porto/13.1.0/page-services.html'],['Rhythm · project-led portfolio','https://rhythm.bestlooker.pro/rhythm-original/special-product-designer.html']]);
const rules=Object.freeze({
 Etsy:{link:'https://www.etsy.com/sell',label:'Etsy seller setup',guide:'https://help.etsy.com/hc/en-us/articles/115015628347-How-to-Manage-Your-Digital-Listings',hint:'Digital download: list completed buyer files, preview images and the delivery format clearly.',terms:'State that this is digital only. Review Etsy’s applicable originality and AI-disclosure policies. Do not supply a demo link instead of the purchased files.'},
 ThemeForest:{link:'https://help.author.envato.com/hc/en-us/articles/53981083605913-Author-applications-are-paused',label:'Envato application status',guide:'https://help.author.envato.com/hc/en-us/articles/360000471943-How-to-Upload-Your-Items-to-Envato',hint:'New author applications are paused. The upload guide is for existing approved authors; recheck the official status before planning a launch.',terms:'Use the license selected on Envato. State support, dependencies, and which assets are preview-only; hosting and installation are separate unless agreed.'},
 'Creative Market':{link:'https://creativemarket.com/sell',label:'Apply for a Creative Market shop',hint:'Prepare the buyer ZIP, screenshots and a clear list of compatible editors. Seller application is separate.',terms:'State exact files, licenses and dependencies; label preview-only assets. The selected marketplace license applies.'},
 Gumroad:{link:'https://gumroad.com/help/article/149-adding-a-product',label:'Gumroad product setup',hint:'Add the buyer files and previews; set your price and test the delivery process separately.',terms:'List included support, editable formats, asset rights and preview-only dependencies. Hosting and domains are separate unless stated.'},
 Payhip:{link:'https://help.payhip.com/article/59-adding-a-digital-product',label:'Payhip digital product guide',hint:'Create a digital product, attach the buyer ZIP, then add listing media, description and a manual price.',terms:'Describe the license, compatible formats, usage restrictions and support. Hosting is not included unless separately agreed.'},
 Fiverr:{link:'https://www.fiverr.com/start_selling',label:'Fiverr seller setup',hint:'Use a custom service offer and add delivery, revisions, gallery media and buyer requirements.',terms:'Agree delivery time, revision rounds and rights in advance. Extra pages, hosting, payment and ongoing maintenance are separate unless agreed.'}
});
function verifiedSellerUrl(platform,raw){
  try{
   const u=new URL(String(raw||'').trim());
   if(u.protocol!=='https:'||u.username||u.password||u.port||!Object.hasOwn(sellerHosts,platform)||!sellerHosts[platform].includes(u.hostname))return '';
   const sensitive=/^(?:token|access_token|key|api_key|password|secret|code|signature|sig|authorization)$/i;
   if([...u.searchParams.keys(),...new URLSearchParams(u.hash.replace(/^#\??/,'')).keys()].some(k=>sensitive.test(k)))return '';
   return u.href;
  }catch{return '';}
}
function configuration(c,id,theme,shape){
 const p=presets.find(x=>x.id===id)||presets[0], out={...c,...p.settings};
 if(p.freshLinks){out.sitePrivacyUrl='';out.siteTermsUrl='';if(!p.settings.siteKitNiche)delete out.siteKitNiche;delete out.edits;}
 if(theme){
  out.siteTheme=theme==='current'?(c.siteTheme||''):theme==='sea-sun'?'sea-sun':'';
 }
 if(shape)out.siteImageShape=shape==='current'?(c.siteImageShape||''):['rounded','curved','square'].includes(shape)?shape:'';
 return out;
}
function exactPages(c){
 if(!webCats.has(c.category))return [];
 return root.Studio.sitePages(c).map(p=>({file:p.file,label:p.label,utility:utility.has(p.file)}));
}
function copy(c,platform,offer){
 const any=rules[platform]||rules.Etsy, custom=offer==='custom', web=webCats.has(c.category), list=exactPages(c);
 const brand=String(c.brand||'Website template').trim().slice(0,100);
 const pages=list.length?list.length+' HTML files: '+list.map(x=>x.file).join(', ')+'. Core: '+list.filter(x=>!x.utility).map(x=>x.label.replace(' page','')).join(', ')+'.':'No website pages; this is a design-only product. Confirm the final artboard formats in the ZIP.';
 const hasCheckout=list.some(x=>x.file==='checkout.html');
 const policy=list.some(x=>['privacy.html','terms.html'].includes(x.file));
 const title=(brand+' | '+(web?(custom?'Custom responsive website':'Responsive HTML website template'):(custom?'Custom digital design':'Editable digital design'))).slice(0,140);
 const description=web
   ?(custom?'I will customise this responsive website for your brand using the brief we agree before work starts. ':'A responsive, standalone HTML website template for a ready-made digital download. ')+pages
   :(custom?'I will prepare an editable design matching your supplied brief.':'Ready-made editable digital design. No custom setup is included.');
 const included=web?'Static HTML/CSS/JavaScript pages listed above; buyer/setup instructions; Signal Desk editable source when included in the buyer ZIP. Only use images you have permission to redistribute.':'The editable source and preview files shown in the final buyer ZIP. Check dimensions, format, and editor requirements before listing.';
 const limitations=web?'Not a WordPress, Shopify, Framer or Webflow theme. No hosting, domain or payment gateway included. The contact form opens an email app. '+(hasCheckout?'Cart and checkout are an order summary only; no payment, shipping or tax calculation. ':'')+(policy?'Privacy and Terms files are editable drafts, not legal advice. ':''):'No hosting or marketplace publication included. Preview-only imagery is not part of the editable product unless listed.';
 const requirements=custom?'Business or project name, goal, audience, logo and palette, approved copy, rights-cleared images, contact links and requested pages. Invite a collaborator for an agreed handoff; never send a password.':'No buyer input is required for instant download. The buyer supplies their own copy, rights-cleared media and hosting if needed.';
 const demo=web?'Add your own public HTTPS demo when available. Show desktop and mobile with readable text, menu and a representative page; do not link the private editor or a benchmark as your own demo.':'Add original previews showing the actual assets. Label staged mockups and preview-only assets.';
 const checklist='□ Compare this page list with the extracted ZIP.\n□ Test navigation, CTA and mobile layout.\n□ Replace sample copy and fictional contact details.\n□ Check image and font rights and AI disclosure.\n□ Set price and currency manually.\n□ Review marketplace rules and upload the buyer ZIP and media separately.';
 return {title,description,pages,included,limitations,requirements,terms:any.terms,demo,checklist};
}
const supportedImage=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+=*)$/;
function assets(c){
 const arr=[
  ['Hero',c.category==='portfolio'&&c.sitePortfolio==='personal'?c.siteProfilePhoto||c.sitePersonalHeroArt:c.photos?.[0]],['About',c.siteAboutPhoto||c.photos?.[1]],['Logo',c.siteLogo],
  ...(c.photos||[]).slice(2,8).map((v,i)=>['Image '+(i+3),v]),
  ...(c.products||[]).slice(0,12).map((v,i)=>['Product '+(i+1),v?.photo]),
  ...(c.siteGallery||[]).slice(0,12).map((v,i)=>['Gallery '+(i+1),v])
 ];
 const seen=new Set;
 return arr.flatMap(([slot,v])=>{
   if(typeof v?.src!=='string'||seen.has(v.src))return [];seen.add(v.src);
   const bytes=supportedImage.exec(v.src),credit=String(v.credit||v.label||'Source not recorded').slice(0,220);
   const publicDomain=v.assetOrigin==='openverse'&&['cc0','pdm'].includes(String(v.assetLicense||'').toLowerCase());
   const own=v.assetOrigin==='upload'||v.assetOrigin==='ai'||/^(Your (?:upload|brand logo)|AI generated \()/i.test(credit);
   return [{slot,credit,src:bytes?v.src:'',ext:bytes?(bytes[1]==='jpeg'?'jpg':bytes[1]):'',sourceUrl:typeof v.assetSourceUrl==='string'&&/^https:\/\/[^\s]+$/i.test(v.assetSourceUrl)?v.assetSourceUrl:'',rights:publicDomain?'public-domain':own?'confirm-rights':'not-cleared'}];
 });
}
root.SDMarketplace=Object.freeze({presets,rules,benchmarks,configuration,exactPages,copy,assets,verifiedSellerUrl});
})(typeof window!=='undefined'?window:globalThis);
