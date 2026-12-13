(function(root){
  'use strict';
  const S=root.Studio;
  const presets=[
    {id:'freelancer',title:'Editorial freelancer',label:'Portfolio · split portrait',type:'portfolio',art:'folio',description:'Framed portrait, a clear introduction and room for selected work.',
      brand:'Your creative practice',headline:'Selected work. Thoughtful design.',intro:'Introduce your practice, the people you work with, and what you bring to a project.',audience:'Independent creative portfolio',theme:'ink-cream',variant:0,
      copy:[['Selected project','Add a real project and describe your contribution.'],['Services','Name the work you offer and how you collaborate.'],['Process','Explain the next step for a prospective client.']]},
    {id:'real-estate',title:'Real-estate advisory',label:'B2B · wide introduction',type:'business',art:'estate',description:'A quiet architectural cover and a practical, services-first layout.',
      brand:'Your property advisory',headline:'Find a space that fits.',intro:'Explain the areas you serve and how you advise buyers, owners or tenants.',audience:'Property advisory services',theme:'cool-slate',variant:1,
      copy:[['Buyer advisory','Describe how you help clients compare options.'],['Owner support','Explain the services you can offer owners.'],['Initial consultation','Tell clients how to start a conversation.']]},
    {id:'restaurant',title:'Restaurant menu',label:'B2C · featured dish first',type:'business',art:'food',description:'A warm menu layout, one featured dish, and two supporting items.',
      brand:'Your kitchen',headline:'Something good is on the menu.',intro:'Introduce your menu and tell guests how to enquire or order.',audience:'Food & hospitality',theme:'ink-cream',variant:2,order:'offer-first',productStyle:'feature-first',
      sample:[['Sample seasonal plate','Describe the ingredients, portion and any allergens.'],['Sample side dish','Replace with your own menu item.'],['Sample special','Add your own availability or serving details.']],
      copy:[['Menu notes','Add dietary and allergen information.'],['Ordering','Explain pickup or delivery only if offered.'],['Specials','Share real seasonal availability.']]},
    {id:'skincare',title:'Skincare collection',label:'B2C · details first',type:'business',art:'skin',description:'A clean product introduction with routine and usage copy before the imagery.',
      brand:'Your skincare collection',headline:'A simple daily ritual.',intro:'Describe your collection and how each product fits a daily routine. Use only claims you can support.',audience:'Care & routine',theme:'sea-sun',variant:1,order:'story-first',productStyle:'details-first',
      sample:[['Sample cleanser','Add your actual ingredients and usage instructions.'],['Sample moisturiser','Replace with details for your own product.']],
      copy:[['Routine','Show the intended order of use.'],['Ingredients','List only what the real product contains.'],['Care notes','Add your own instructions and cautions.']]},
    {id:'furniture',title:'Furniture showroom',label:'B2C · aligned collection',type:'business',art:'chair',description:'A calm split cover and a grid with consistently scaled product artwork.',
      brand:'Your furniture showroom',headline:'Room for everyday living.',intro:'Introduce your collection, materials and the kinds of spaces it suits.',audience:'Furniture & interiors',theme:'cool-slate',variant:0,order:'offer-first',productStyle:'grid',
      sample:[['Sample lounge chair','Add actual dimensions, finishes and care.'],['Sample side table','Replace with your own product and details.'],['Sample bench','Describe the real materials and lead time.']],
      copy:[['Materials','List your available materials and finishes.'],['Size guide','Add actual dimensions and clearances.'],['Delivery','Explain only the delivery options you provide.']]}
  ];
  const paths={
    folio:'<rect x="48" y="36" width="94" height="118" rx="15" opacity=".17" fill="currentColor"/><rect x="112" y="51" width="80" height="106" rx="15" fill="none" stroke="currentColor" opacity=".48"/><path d="M65 62h54M65 76h27M65 139h49" stroke="currentColor" fill="none" opacity=".5" stroke-width="5" stroke-linecap="round"/>',
    estate:'<path d="m43 105 53-47 39 31 32-25 31 26v59H43Z" fill="currentColor" opacity=".17"/><path d="m43 105 53-47 39 31 32-25 31 26M52 148h140M86 148v-33h28v33M152 112h24v23h-24z" stroke="currentColor" opacity=".55" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
    food:'<ellipse cx="121" cy="139" rx="74" ry="12" fill="currentColor" opacity=".14"/><circle cx="121" cy="91" r="50" fill="none" stroke="currentColor" stroke-width="5" opacity=".44"/><circle cx="121" cy="91" r="37" fill="currentColor" opacity=".15"/><path d="M104 84c0-22 35-15 34 2-2 14-26 17-34-2ZM101 102c10 1 25 5 37-2" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity=".76"/><path d="M55 56v68m130-68v68" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity=".5"/>',
    skin:'<ellipse cx="120" cy="150" rx="64" ry="11" fill="currentColor" opacity=".13"/><rect x="98" y="58" width="51" height="83" rx="12" fill="currentColor" opacity=".22"/><path d="M112 57V36h23v21m-26 46h26m-21 9h17" stroke="currentColor" fill="none" stroke-width="4" stroke-linecap="round" opacity=".58"/><rect x="58" y="97" width="38" height="41" rx="9" fill="currentColor" opacity=".34"/><path d="M59 96h37" stroke="currentColor" stroke-width="4" opacity=".54"/>',
    chair:'<ellipse cx="121" cy="149" rx="76" ry="12" fill="currentColor" opacity=".14"/><path d="M69 111h102v16H69zm8-11V63c0-13 10-21 23-21h32c13 0 23 8 23 21v37z" fill="currentColor" opacity=".3"/><path d="M77 128v18m86-18v18M60 103h118m-89-21h55" stroke="currentColor" fill="none" stroke-width="5" stroke-linecap="round" opacity=".6"/>'
  };
  const alternatives={
    food:'<ellipse cx="119" cy="139" rx="69" ry="12" fill="currentColor" opacity=".13"/><path d="M54 86h131c-6 35-31 50-65 50S61 121 54 86z" fill="currentColor" opacity=".19"/><path d="M57 85h126m-94-14c6-18 14-8 18-20m11 20c6-18 14-8 18-20" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" opacity=".6"/>',
    skin:'<ellipse cx="122" cy="145" rx="70" ry="12" fill="currentColor" opacity=".14"/><rect x="72" y="76" width="99" height="60" rx="15" fill="currentColor" opacity=".23"/><path d="M86 76V63h71v13M96 108h47" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" opacity=".6"/>',
    chair:'<ellipse cx="121" cy="148" rx="72" ry="12" fill="currentColor" opacity=".15"/><path d="M60 75h120v16H60z" fill="currentColor" opacity=".39"/><path d="m78 91-6 52m89-52 6 52m-90-37h83" stroke="currentColor" stroke-width="5" stroke-linecap="round" opacity=".57"/>'
  };
  const third={
    food:'<ellipse cx="122" cy="145" rx="66" ry="13" fill="currentColor" opacity=".14"/><path d="M61 111h122l-19 19H79z" fill="currentColor" opacity=".35"/><path d="M85 107c4-27 15-43 37-43s33 16 37 43m-45-49h16" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" opacity=".7"/>',
    chair:'<ellipse cx="122" cy="146" rx="74" ry="12" fill="currentColor" opacity=".14"/><path d="M53 82h134v19H53z" fill="currentColor" opacity=".38"/><path d="M72 99v44m96-44v44m-96-16h96" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" opacity=".61"/>'
  };
  function art(which,index=0){
    if(!Object.hasOwn(paths,which))return '';
    const body=(index===2&&Object.hasOwn(third,which)?third[which]:index>0&&Object.hasOwn(alternatives,which)?alternatives[which]:paths[which]);
    return '<svg viewBox="0 0 240 180" aria-hidden="true" focusable="false">'+body+'</svg>';
  }
  function pick(id){return presets.find(x=>x.id===id)||null}
  function config(id){
    const p=pick(id);if(!p)return null;
    const portfolio=p.type==='portfolio',estate=p.id==='real-estate';
    const c={category:p.type,siteStarter:p.id,brand:p.brand,headline:p.headline,description:p.intro,audience:p.audience,email:'',cta:portfolio?'Discuss a project':estate?'Send an inquiry':'Browse products',siteTheme:p.theme,variant:p.variant,siteDesignDirection:portfolio?'warm-editorial':estate?'studio-editorial':'product-showcase',siteVisualNiche:portfolio?'creative':estate?'real-estate':'ecommerce',style:'Editorial',siteHeroFrame:portfolio?'soft':'',siteAboutMode:'none',siteLegalDrafts:'hide',siteCommerce:'',siteProductStyle:p.productStyle||'grid',siteOrderStyle:p.order||'',entries:p.copy.map(([title,detail])=>({title,detail})),...(portfolio?{sitePortfolio:'freelance'}:{siteMarket:estate?'b2b':'b2c'})};
    if(p.sample)c.products=p.sample.map(([name,description],i)=>({name,description,price:'',starterArt:p.art,starterArtIndex:i}));
    return c;
  }
  S.websiteStarters=()=>presets.map(({id,title,label,type,art,description})=>({id,title,label,type,art,description}));
  S.siteStarter=pick;
  S.websiteStarterConfig=config;
  S.starterIllustration=art;
})(typeof window==='undefined'?globalThis:window);
