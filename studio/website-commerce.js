(function(root){
 'use strict';
 const S=root.Studio, get=S.siteStarter, config=S.websiteStarterConfig, list=S.websiteStarters;
 const profiles=Object.freeze({
  retail:{title:'Retail collection',nav:'Shop',shop:'Explore the collection',cta:'Browse products',lead:'Browse the collection, then open an item for its details.',setup:'Product-led storefront, variants and delivery notes.',fields:['Size or variant','Material or specifications','Availability'],delivery:'Shipping and delivery',returns:'Returns and exchanges',order:['hero','products','features','about','faq','cta']},
  skincare:{title:'Skincare collection',nav:'Collection',shop:'Shop the routine',cta:'Explore the routine',lead:'Compare the collection and see the information supplied for each product.',setup:'A routine-led collection with product usage, ingredients and cautions.',fields:['How to use','Ingredients','Cautions and storage'],delivery:'Shipping and delivery',returns:'Returns and exchanges',order:['hero','features','products','about','faq','cta']},
  restaurant:{title:'Restaurant menu',nav:'Menu',shop:'Explore the menu',cta:'View the menu',lead:'Browse the menu and check the ingredients or allergen notes for each dish.',setup:'Featured dish, menu list and optional pickup information.',fields:['Ingredients and portion','Dietary and allergen notes','Available times'],delivery:'Pickup and delivery',returns:'Order changes and cancellations',order:['hero','products','features','faq','about','cta']},
  textile:{title:'Textile collection',nav:'Fabrics',shop:'Explore the fabrics',cta:'Browse the fabrics',lead:'Compare fabrics and open an item for its composition, dimensions and care.',setup:'Material-led collection with room for width, weight, care and swatch details.',fields:['Composition and weight','Width and minimum order','Care and swatches'],delivery:'Samples and delivery',returns:'Returns and exchanges',order:['hero','features','products','about','faq','cta']},
  furniture:{title:'Furniture showroom',nav:'Showroom',shop:'Browse the showroom',cta:'Explore the showroom',lead:'Open a piece to check its size, finishes and delivery information.',setup:'Showroom with a lead piece and supporting product details.',fields:['Dimensions and clearance','Materials and finishes','Care and lead time'],delivery:'Delivery and assembly',returns:'Returns and exchanges',order:['hero','products','about','features','faq','cta']},
  digital:{title:'Digital products',nav:'Downloads',shop:'Explore the digital kits',cta:'See the digital kits',lead:'Open a kit for its files, compatibility and usage terms.',setup:'A digital collection with file counts, requirements and licence details.',fields:['What is included','Formats and compatibility','Usage and licence'],delivery:'Digital delivery',returns:'Support and refunds',order:['hero','products','features','faq','about','cta']}
 });
 const starterProfiles={
  'retail-essentials':'retail','skincare':'skincare','citrus-editorial-collection':'skincare','restaurant':'restaurant','textile-studio':'textile','furniture':'furniture',
  'amber-bento-studio':'digital','pastel-glass-shop':'digital','pearl-glass-studio':'digital'
 };
 const retail={id:'retail-essentials',type:'business',art:'tiles',title:'Everyday Essentials Store',label:'B2C · retail storefront',
  description:'A clean product grid with original illustrations, optional product pages, and manual order enquiries.'};
 function profileKey(c){
  if(c?.category!=='business'||c.siteMarket!=='b2c')return '';
  return Object.hasOwn(profiles,c.siteShopProfile)?c.siteShopProfile:starterProfiles[c.siteStarter]||'retail';
 }
 function profile(c){const key=profileKey(c);return key?{key,...profiles[key]}:null;}
 function text(raw,max=3000){return typeof raw==='string'?raw.trim().slice(0,max):'';}
 function products(c){
  if(!profileKey(c)||c.siteProductPages!=='yes')return [];
  return (Array.isArray(c.products)?c.products:[]).slice(0,12).flatMap((p,i)=>text(p?.name,100)?[{page:'shop-product:'+i,file:'product-'+(i+1)+'.html',title:text(p.name,100),i}]:[]);
 }
 function policies(c){
  const p=profile(c);if(!p)return [];
  return [['shop-delivery','store-delivery.html',p.delivery,c.siteShopDelivery],['shop-returns','store-returns.html',p.returns,c.siteShopReturns]]
    .flatMap(([page,file,title,raw])=>text(raw)?[{page,file,title,link:file,content:text(raw)}]:[]);
 }
 const presetDetails=(id,base)=>{
   const key=starterProfiles[id];if(!key||base?.siteMarket!=='b2c')return base;
   const additions={siteShopProfile:key,siteProductPages:'yes',siteCommerce:'',siteLegalDrafts:'hide'};
   // Preserve explicit finish values from existing presets, including Liquid Glass and Citrus.
   if(key==='restaurant')Object.assign(additions,{siteLayoutTone:'light',siteNavMode:'hamburger'});
   if(key==='furniture')Object.assign(additions,{siteProductStyle:'feature-first',siteLayoutFamily:'editorial'});
   if(key==='textile')Object.assign(additions,{siteProductStyle:'grid',siteLayoutFamily:'editorial'});
   return {...base,...additions};
 };
 S.websiteStarters=()=>[retail,...list()];
 S.siteStarter=id=>id===retail.id?{...get('pastel-glass-shop'),...retail}:get(id);
 S.websiteStarterConfig=id=>{
   const base=id===retail.id?config('pastel-glass-shop'):config(id);
   if(!base)return null;
   if(id!==retail.id)return presetDetails(id,base);
   const products=[
    {name:'Sample everyday item',description:'Replace with the product name, photographs, real specifications and price.',price:'',starterArt:'tiles',starterArtIndex:0},
    {name:'Sample collection item',description:'Show the actual options and availability for this product.',price:'',starterArt:'tiles',starterArtIndex:1}
   ];
   return presetDetails(id,{...base,siteStarter:id,siteVisualSample:'',siteTheme:'cool-slate',siteMarket:'b2c',siteLayoutFamily:'editorial',siteCardFinish:'solid',variant:0,brand:'Your everyday store',headline:'Good things for everyday life.',description:'Show your collection, help people compare options, and make it easy to ask about an item.',audience:'Everyday retail',entries:[{title:'Product details',detail:'Add useful dimensions or variants.'},{title:'Availability',detail:'Describe the stock or order process you actually offer.'},{title:'Ordering',detail:'Explain your usual order channel.'}],products});
 };
 S.siteShopProfile=profile;
 S.siteShopProfileOptions=()=>Object.entries(profiles).map(([key,p])=>({key,title:p.title}));
 S.siteShopProducts=products;
 S.siteShopPolicies=policies;
})(typeof window==='undefined'?globalThis:window);
