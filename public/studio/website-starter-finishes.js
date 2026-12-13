(function(root){
  'use strict';
  const S=root.Studio;
  const list=S.websiteStarters,pick=S.siteStarter,configure=S.websiteStarterConfig,cover=S.siteStarterCover;
  const additions=[
    {id:'pearl-glass-studio',source:'pastel-glass-shop',type:'business',art:'tiles',title:'Pearl Glass Digital Studio',
      label:'Digital products · Liquid Glass',description:'Pearl, blue and lilac Bento tiles with frosted cards and softly raised highlights.',
      patch:{siteTheme:'pearl-prism',siteCardFinish:'liquid-glass',siteButtonLook:'liquid-glass',siteLayoutFamily:'bento',variant:0,
        brand:'Your digital studio',headline:'Useful design, made clearer.',description:'Introduce your digital collection, show the formats you provide, and invite people to explore the work.'}},
    {id:'citrus-editorial-collection',source:'skincare',type:'business',art:'skin',title:'Citrus Editorial Collection',
      label:'B2C · cream and orange editorial',description:'A warm cream canvas, a citrus accent and a tactile outline action with clean editorial spacing.',
      patch:{siteTheme:'citrus-paper',siteCardFinish:'solid',siteButtonLook:'raised-outline',siteLayoutFamily:'editorial',variant:0,siteProductStyle:'grid',siteOrderStyle:'offer-first',
        brand:'Your product collection',headline:'Give everyday essentials room to shine.',description:'Introduce your collection, describe the actual products, and show how buyers can get in touch.'}}
  ];
  const byId=(id)=>additions.find(v=>v.id===id);
  S.websiteStarters=()=>[...additions.map(({id,type,art,title,label,description})=>({id,type,art,title,label,description})),...list()];
  S.siteStarter=(id)=>{const v=byId(id);return v?{...pick(v.source),...v}:pick(id);};
  S.websiteStarterConfig=(id)=>{const v=byId(id);return v?{...configure(v.source),...v.patch,siteStarter:v.id,siteVisualSample:v.id}:configure(id);};
  S.siteStarterCover=(c)=>{
    const v=byId(c?.siteStarter);
    return v&&c.siteVisualSample===v.id?cover({...c,siteStarter:v.source,siteVisualSample:v.source}):cover(c);
  };
})(typeof window==='undefined'?globalThis:window);
