/* Signaldesk Studio — responsive HTML landing pages / websites.
 * Same brand, palette, fonts, icons and photos as the layered designs.
 */
(function (root) {
  'use strict';
  const S = root.Studio;
  const esc = (s) => S.escXml(s);
  const filledInk=surface=>{
    const opposite=S.readableOn(surface,'#000000','#ffffff');
    return opposite==='#000000'&&S.contrast(surface,'#111111')>=4.5?'#111111':opposite;
  };
  const icon3d = (name, pal) => {
    const d = { w: 100, h: 106, bg: null, layers: S.iconLayers3d(name, 12, 10, 76, { main: '#ffffff', tint: pal.s, accent: pal.a, cut: pal.p, depth: S.mix(pal.p, '#000000', 0.45) }) };
    return S.svg(d).replace('<svg ', '<svg aria-hidden="true" class="ic" ');
  };
  const iconSvg = (name, main, accent, cut) => {
    const d = { w: 100, h: 100, bg: null, layers: S.iconLayers(name, 0, 0, 100, { main, accent, cut }) };
    return S.svg(d).replace('<svg ', '<svg aria-hidden="true" class="ic" ');
  };
  function productDestination(c, item) {
    const mode=c.siteOrderMode;
    if(mode==='whatsapp'){
      const digits=String(c.siteWhatsApp||'').trim().replace(/[+() .-]/g,'');
      if(/^[1-9]\d{7,14}$/.test(digits)) return { href:'https://wa.me/'+digits+'?text='+encodeURIComponent('Hello, I am interested in '+String(item||c.brand||'your product')+'.'), label:'Ask on WhatsApp' };
    }
    if(mode==='listing'){
      try {
        const u=new URL(String(c.siteListingUrl||'').trim());
        if(u.protocol==='https:'&&!u.username&&!u.password&&u.hostname.includes('.')) return {href:u.href,label:'View listing'};
      }catch{}
    }
    return {href:'contact.html',label:'Enquire'};
  }
  const commerceOn=c=>c.category==='business'&&c.siteMarket!=='b2b'&&c.siteCommerce==='yes';
  const currencyOf=c=>['PKR','USD','GBP','EUR','AED'].includes(c.siteCurrency)?c.siteCurrency:'PKR';
  function orderPrice(value){
    const raw=String(value??'').trim();
    const normalized=/^\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?$/.test(raw)?raw.replace(/,/g,''):raw;
    return /^\d{1,8}(?:\.\d{1,2})?$/.test(normalized)?Math.round(Number(normalized)*100):null;
  }
  function checkoutProducts(c){
    if(!commerceOn(c))return [];
    return (Array.isArray(c.products)?c.products:[]).slice(0,12).flatMap((p,i)=>{
      const price=orderPrice(p?.price),name=String(p?.name||'').trim();
      return price!==null&&name?[{id:i,name:name.slice(0,100),price}]:[];
    });
  }
  function cartScript(products,currency,whatsapp){
    const data=JSON.stringify({products,currency,whatsapp}).replace(/</g,'\\u003c');
    return `<script id="sd-cart">(function(data){
      var rows=document.getElementById('cartRows'),total=document.getElementById('cartTotal'),next=document.querySelector('[data-cart-next]'),order=document.querySelector('[data-cart-order]');
      var items=new Map(data.products.map(function(x){return [x.id,x]})),state={};
      function unpack(str){
        var result={};if(!/^#cart-[0-9.,-]{0,190}$/.test(str))return result;
        str.slice(6).split(',').forEach(function(p){var a=p.split('.'),id=Number(a[0]),n=Number(a[1]);if(a[0]!==''&&items.has(id)&&Number.isInteger(n)&&n>0&&n<=99)result[id]=n;});return result;
      }
      function pack(){return '#cart-'+Object.keys(state).map(function(k){return k+'.'+state[k];}).join(',')}
      function money(v){return data.currency+' '+(v/100).toFixed(v%100?2:0);}
      state=unpack(document.body.dataset.cartFragment||(location.hash.startsWith('#cart-')?location.hash:new URLSearchParams(location.search||'').get('cart')));
      function draw(){
        var n=0,s=0,summary=[];if(rows)rows.replaceChildren();
        Object.keys(state).forEach(function(k){var x=items.get(Number(k)),q=state[k];if(!x)return;
          n+=q;s+=q*x.price;var line=x.name+' × '+q+' · '+money(q*x.price);summary.push(line);
          if(rows){var el=document.createElement('div'),txt=document.createElement('span'),minus=document.createElement('button');el.className='cart-row';txt.textContent=line;minus.type='button';minus.textContent='Remove one';minus.dataset.cartMinus=k;el.append(txt,minus);rows.append(el);}
        });
        if(rows&&!n){var p=document.createElement('p');p.textContent='Your cart is empty.';rows.append(p);}
        document.querySelectorAll('[data-cart-link]').forEach(function(a){a.href='cart.html'+pack();a.textContent='Cart ('+n+')';});
        document.querySelectorAll('[data-site-home]').forEach(function(a){a.href='index.html'+pack();});
        if(next){next.href='checkout.html'+pack();next.hidden=!n;}
        document.querySelectorAll('a[href]').forEach(function(a){
          if(a.hasAttribute('data-cart-link')||a.hasAttribute('data-cart-next')||a.hasAttribute('data-site-home'))return;
          var m=(a.getAttribute('href')||'').match(/^((?:index|about|contact|cart|checkout|privacy|terms|work|product-[0-9]+|store-(?:delivery|returns)|page-[a-z0-9]+(?:-[a-z0-9]+)*)\\.html)(?:\\?cart=[^#]*)?(#.*)?$/);
          if(!m)return;
          var hash=m[2]||'';if(hash.startsWith('#cart-'))hash='';
          a.setAttribute('href',m[1]+'?cart='+encodeURIComponent(pack())+hash);
        });
        if(total)total.textContent=money(s);
        if(order){order.hidden=!n||!data.whatsapp;if(n&&data.whatsapp)order.href='https://wa.me/'+data.whatsapp+'?text='+encodeURIComponent('I would like to ask about:\\n'+summary.join('\\n')+'\\nSubtotal: '+money(s));}
      }
      document.addEventListener('click',function(e){
        var b=e.target.closest('[data-cart-add],[data-cart-minus]');if(!b)return;
        var id=Number(b.dataset.cartAdd??b.dataset.cartMinus);if(!items.has(id))return;
        var q=Math.min(99,(state[id]||0)+(b.dataset.cartAdd!==undefined?1:-1));if(q>0)state[id]=q;else delete state[id];
        try{history.replaceState(null,'',pack());}catch{}
        if(window.parent!==window)parent.postMessage({sd:1,type:'cartHash',hash:pack()},'*');
        draw();var live=document.getElementById('cartStatus');if(live)live.textContent=b.dataset.cartAdd!==undefined?'Added to cart.':'Cart updated.';
      });
      draw();
    })(${data});</script>`;
  }
  const socialPlatforms={instagram:['Instagram','◎'],linkedin:['LinkedIn','in'],behance:['Behance','Bē'],facebook:['Facebook','f'],youtube:['YouTube','▶'],pinterest:['Pinterest','P'],github:['GitHub','GH'],tiktok:['TikTok','♪'],dribbble:['Dribbble','◉'],whatsapp:['WhatsApp','◔'],x:['X','𝕏'],custom:['Website','↗']};
  const optionalFooterUrl=raw=>{try{const u=new URL(String(raw||''));return u.protocol==='https:'&&!u.username&&!u.password&&u.hostname.includes('.')?u.href:'';}catch{return '';}};
  function legalTargets(c){const show=c.category==='business'&&c.siteMarket==='b2c'?c.siteLegalDrafts==='draft':c.siteLegalDrafts!=='hide';return [{file:'privacy.html',page:'privacy',title:'Privacy',url:optionalFooterUrl(c.sitePrivacyUrl)},{file:'terms.html',page:'terms',title:'Terms',url:optionalFooterUrl(c.siteTermsUrl)}].map(x=>({...x,link:x.url||(show?x.file:'')})).filter(x=>x.link);}
  const CUSTOM_SLUG=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  function customPageSlug(value){
    return typeof value==='string'?value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').slice(0,48).replace(/^-|-$/g,''):'';
  }
  function customSitePages(c){
    if(!Array.isArray(c?.siteCustomPages))return [];
    const seen=new Set(),pages=[];
    for(const p of c.siteCustomPages.slice(0,24)){
      if(typeof p?.slug!=='string'||!CUSTOM_SLUG.test(p.slug)||p.slug.length>48||seen.has(p.slug)||typeof p.title!=='string'||typeof p.content!=='string')continue;
      const title=p.title.trim().slice(0,70), content=p.content.trim().slice(0,8500);if(!title||!content)continue;
      seen.add(p.slug);pages.push({slug:p.slug,title,content,file:'page-'+p.slug+'.html'});if(pages.length===8)break;
    }
    return pages;
  }
  const LAYOUT_FAMILIES=Object.freeze({
    editorial:{label:'Editorial',detail:'Left-aligned copy, a split image, and a calm editorial rail.'},
    bento:{label:'Bento Grid',detail:'Uneven tile spans and one anchor card, stacked on phones.'},
    neo:{label:'Neo-brutalism',detail:'Bold type, a hard-edged grid and short offset shadows.'}
  });
  function siteLayoutFamily(c){return typeof c?.siteLayoutFamily==='string'&&Object.hasOwn(LAYOUT_FAMILIES,c.siteLayoutFamily)?c.siteLayoutFamily:'';}
  function landingHtml(c, page = 'index') {
    const layoutFamily=siteLayoutFamily(c),b2bPlan=S.b2bStarterPresentation?.(c),b2bRefined=(!!b2bPlan||(c.category==='business'&&c.siteMarket==='b2b'))&&c.siteB2BEdition==='refined';
    const pal = S.palette(c), v = Math.max(0, Math.trunc(+c.variant || 0)) % 3, dark = c.siteLayoutTone==='dark'||(c.siteLayoutTone!=='light'&&v===2), centered = v === 1;
    const typeShopKey=S.siteShopProfile?.(c)?.key||'';
    const nicheType=typeShopKey==='digital'?'digital':typeShopKey?'retail':c.category==='portfolio'?'editorial':'corporate';
    const typeChoice=c.siteTypeDirection??(Number.isInteger(parseInt(c.fontPair,10))&&parseInt(c.fontPair,10)>=0?'':'niche');
    const typeDirection=typeChoice==='niche'?nicheType:typeChoice;
    const typeStyle=({
      corporate:{h:'Manrope',hw:750,b:'Inter',google:'Inter:wght@400..750&family=Manrope:wght@400..800'},
      retail:{h:'Fraunces',hw:650,b:'DM Sans',google:'DM+Sans:wght@400..750&family=Fraunces:wght@400..700'},
      editorial:{h:'Newsreader',hw:600,b:'Inter',google:'Inter:wght@400..750&family=Newsreader:wght@400..700'},
      digital:{h:'Manrope',hw:750,b:'DM Sans',google:'DM+Sans:wght@400..750&family=Manrope:wght@400..800'}
    })[typeDirection];
    const heroDepth=['glass','clay','studio'].includes(c.siteHeroDepth)?c.siteHeroDepth:'';
    const f = typeStyle||S.fonts(c, S.rng(`${c.brand}|fonts|${c.seed || 0}|${c.siteTypographyVariant??(c.variant || 0)}`));
    const entries = (c.entries && c.entries.length ? c.entries : [{ title: 'Feature', detail: 'Describe the benefit.' }]).slice(0, 6);
    const portfolio = c.category === 'portfolio', lead=c.category==='landing'&&c.siteKitNiche==='lead';
    const b2b=c.category==='business'&&c.siteMarket==='b2b', b2c=c.category==='business'&&c.siteMarket==='b2c';
    let booking='contact.html';try{const u=new URL(String(c.siteBooking||''));if(u.protocol==='https:'&&!u.username&&!u.password&&u.hostname.includes('.'))booking=u.href;}catch{}
    const direction=S.siteDesignDirection?.(c),directionId=direction?.id||'current';
    const quiet=directionId==='quiet-portfolio',warm=directionId==='warm-editorial',studio=directionId==='studio-editorial',showcase=directionId==='product-showcase';
    const hasStoreItems=Array.isArray(c.products)&&c.products.some(p=>typeof p?.name==='string'&&!!p.name.trim());
    const storefrontLink=b2c&&hasStoreItems;
    const productStyle=['grid','feature-first','details-first','slides','pricing','pricing-feature'].includes(c.siteProductStyle)?c.siteProductStyle:'grid';
    const pricingCards=(c.category==='business'&&c.siteMarket==='b2c')&&['pricing','pricing-feature'].includes(productStyle);
    const orderStyle=['offer-first','story-first','faq-first','portfolio-first'].includes(c.siteOrderStyle)?c.siteOrderStyle:(direction?.order||'');
    const portfolioLook=portfolio&&['ink','gallery','bold'].includes(c.sitePortfolioLook)?c.sitePortfolioLook:'';
    const portfolioMode=portfolio&&['personal','freelance','gallery','showcase'].includes(c.sitePortfolio)?c.sitePortfolio:'';
    const heroFrame=portfolio&&['soft','abstract','full'].includes(c.siteHeroFrame)?c.siteHeroFrame:'';
    const socials=Array.isArray(c.siteSocial)?c.siteSocial:[{platform:'instagram',url:c.siteInstagram},{platform:'linkedin',url:c.siteLinkedIn},{platform:'behance',url:c.siteBehance}];
    const socialLinks=socials.slice(0,10).flatMap(({platform,url,label}={})=>{try{const u=new URL(String(url||'')),p=Object.hasOwn(socialPlatforms,platform)?socialPlatforms[platform]:socialPlatforms.custom;return u.protocol==='https:'&&!u.username&&!u.password&&u.hostname.includes('.')?[[platform==='custom'?String(label||p[0]).slice(0,40):p[0],p[1],u.href]]:[];}catch{return [];}}).filter((x,i,xs)=>xs.findIndex(y=>x[2]===y[2])===i);
    const footerStyle=((c.category==='business'&&c.siteMarket!=='b2c')||b2bPlan)&&['compact','contrast'].includes(c.siteFooterStyle)?c.siteFooterStyle:'';
    const b2bComposition=(c.siteMarket==='b2b'||b2bPlan)&&['magazine','corporate','cinematic'].includes(c.siteB2BComposition)?c.siteB2BComposition:'';
    const b2bCardShape=['soft','square','cut'].includes(c.siteMotif)?c.siteMotif:'';
    const b2bHeroSide=(c.siteMarket==='b2b'||b2bPlan)&&['text-left','image-left'].includes(c.siteB2BHeroSide)?c.siteB2BHeroSide:'';
    const navPresentation=['inline','masthead','drawer'].includes(c.siteNavPresentation)?c.siteNavPresentation:'';
    const heroComposition=['split','reverse','spotlight','type'].includes(c.siteHeroComposition)?c.siteHeroComposition:'';
    const navMode=['hamburger','wrap'].includes(c.siteNavMode)?c.siteNavMode:'wrap';
    const realMail=raw=>{const a=String(raw||'').trim().slice(0,120);return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a)&&!/@(?:example\.(?:com|org|net)|[^.]+\.example)$/i.test(a)?a:'';};
    const b2cEmail=realMail(c.siteFooterEmail)||realMail(c.email);
    const publicPhone=String(c.siteFooterPhone||'').trim().slice(0,32),phoneNum=publicPhone.replace(/[ ()-]/g,'');
    const b2cPhone=/^\+[1-9]\d{7,14}$/.test(phoneNum)?publicPhone:'';
    const b2cAddress=String(c.siteFooterAddress||'').trim().slice(0,210);
    const b2cSocial=(!b2c?[]:socialLinks).filter(([, ,href])=>!/(?:^|\.)example\.(?:com|org|net)$|\.(?:example|invalid|test|localhost)$/i.test(new URL(href).hostname));
    const contactDestination=productDestination(c),hasSiteOrderContact=contactDestination.href!=='contact.html';
    const b2cWhatsappDigits=String(c.siteWhatsApp||'').trim().replace(/[+() .-]/g,'');
    const b2cWhatsapp=c.siteFooterWhatsapp==='show'&&/^[1-9]\d{7,14}$/.test(b2cWhatsappDigits);
    const b2cContactConfigured=!!(b2cEmail||b2cPhone||b2cAddress||b2cWhatsapp||hasSiteOrderContact);
    const compactCards=c.siteCardSize==='compact',cardFinish=S.siteCardFinish?.(c)||'default';
    const role=S.portfolioRole?.(c),personal=portfolioMode==='personal';
    const photo=personal?c.siteProfilePhoto||c.sitePersonalHeroArt:(c.photos||[])[0];
    const starter=S.siteStarter?.(c.siteStarter);
    const artworkKind=personal?'personal':portfolio&&c.sitePortfolio==='freelance'?'freelance':b2b&&c.siteVisualNiche==='real-estate'?'real-estate':b2b?'service':b2c?'retail':portfolio?'gallery':'editorial';
    const heroFocus=['center','upper','left','right'].includes(c.siteHeroFocal)?c.siteHeroFocal:'auto';
    const portraitGrid=portfolio&&c.siteHeroGrid==='grid';
    const heroOverlay=!portraitGrid&&c.siteHeroText==='overlay'&&!!photo&&c.siteHeroMode!=='none';
    const menuType=['editorial','modern','classic'].includes(c.siteMenuFont)?c.siteMenuFont:'modern';
    const icons = entries.map((e) => S.iconFor(`${e.title} ${e.detail}`, e.title));
    const poster = !portfolio && c.heroStyle === 'editorial-poster';
    const price = portfolio?'':String(c.heroPrice || '').trim();
    const photo2=Object.hasOwn(c,'siteAboutPhoto')?c.siteAboutPhoto:personal?c.siteProfilePhoto:(c.photos||[])[1]||photo;
    const showHero=c.siteHeroMode!=='none'&&heroComposition!=='type', showAbout=c.siteAboutMode!=='none';
    const logoSrc=typeof c.siteLogo?.src==='string'&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(c.siteLogo.src)?c.siteLogo.src:'';
    const shape=['soft','square','cut'].includes(c.siteMotif)?c.siteMotif:(['soft','square','cut'][v]);
    const art = (cls) => `<div class="art ${cls}" aria-hidden="true"><span class="orb"></span><span class="tile">${iconSvg(S.iconFor(`${c.brand} ${c.headline}`, c.brand), '#ffffff', pal.d, pal.a)}</span><span class="dot"></span></div>`;
    const coverPaths={
      personal:'<path d="M44 165V92a53 53 0 0 1 106 0v73Z" fill="currentColor" opacity=".19"/><circle cx="174" cy="82" r="36" fill="currentColor" opacity=".25"/><path d="M92 127h108M63 155h103" stroke="currentColor" opacity=".32" stroke-width="8" stroke-linecap="round"/>',
      freelance:'<rect x="50" y="40" width="110" height="115" rx="14" fill="currentColor" opacity=".18"/><rect x="111" y="73" width="96" height="83" rx="14" fill="currentColor" opacity=".24"/><circle cx="154" cy="99" r="17" fill="currentColor" opacity=".4"/><path d="M74 64h54M74 76h27" stroke="currentColor" opacity=".37" stroke-width="5" stroke-linecap="round"/>',
      service:'<path d="M44 148h152M62 128h118M80 109h84M94 90h58M107 72h30" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" opacity=".38"/><rect x="41" y="45" width="158" height="119" rx="12" fill="none" stroke="currentColor" opacity=".22"/>',
      'real-estate':'<path d="m43 106 55-47 39 32 31-25 30 26v61H43Z" fill="currentColor" opacity=".17"/><path d="m40 105 58-48 39 32 31-24 32 26M51 151h144M86 151v-34h28v34M153 120h20v20h-20z" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".4"/>',
      retail:'<ellipse cx="120" cy="159" rx="75" ry="13" fill="currentColor" opacity=".19"/><path d="M67 83h106l17 69H50Z" fill="currentColor" opacity=".15"/><path d="M90 83V70c0-17 13-29 30-29s30 12 30 29v13" fill="none" stroke="currentColor" stroke-width="6" opacity=".31"/>',
      gallery:'<rect x="44" y="44" width="151" height="114" rx="7" fill="none" stroke="currentColor" stroke-width="3" opacity=".35"/><path d="m47 146 44-52 37 30 24-20 40 42" fill="currentColor" opacity=".17"/><circle cx="151" cy="78" r="13" fill="currentColor" opacity=".33"/>',
      editorial:'<path d="M44 143 121 43l76 100Z" fill="currentColor" opacity=".19"/><circle cx="154" cy="95" r="37" fill="currentColor" opacity=".22"/><path d="M52 156h135" stroke="currentColor" opacity=".34" stroke-width="5" stroke-linecap="round"/>'
    };
    const sampleCover=S.siteStarterCover?.(c);
    const coverArt=()=>sampleCover?`<div class="art cover-sample" role="img" aria-label="${esc(sampleCover.label)}" style="background-image:url('${sampleCover.src}');background-size:cover;background-position:${sampleCover.focus}"></div>`:`<div class="art cover-fallback cover-fallback-${v}" aria-hidden="true"><svg viewBox="0 0 240 180" focusable="false">${v===1?'<circle cx="117" cy="102" r="73" fill="none" stroke="currentColor" opacity=".18" stroke-dasharray="2 7"/>':v===2?'<rect x="24" y="28" width="192" height="126" rx="10" transform="rotate(-6 120 90)" fill="none" stroke="currentColor" opacity=".19"/>':''}<g transform="${v===1?'translate(13 -1) scale(.9)':v===2?'translate(-3 0)':''}">${starter?S.starterIllustration(starter.art).replace(/^<svg[^>]*>|<\/svg>$/g,''):coverPaths[artworkKind]}</g></svg></div>`;
    const img = (p, cls, alt) => (p ? `<img class="${cls}" src="${esc(p.src)}" alt="${esc(alt)}" loading="lazy">` : art(cls));
    const mail = esc(c.email || 'hello@example.com');
    const year = new Date().getFullYear();
    const bg = dark ? pal.d : pal.l, ink = dark ? '#ffffff' : pal.d, muted = dark ? S.mix('#ffffff', pal.d, 0.3) : S.mix(pal.d, '#ffffff', 0.32), card = dark ? S.mix(pal.d, '#ffffff', 0.07) : '#ffffff';
    const accentInk=S.contrast(pal.p,bg)>=4.5?pal.p:filledInk(bg);
    const accentOnWhite=S.contrast(pal.p,'#ffffff')>=4.5?pal.p:'#111111';
    const ctaDark=S.mix(pal.p,'#000000',.72);
    const customPages=customSitePages(c),openCustom=customPages.find(p=>page==='custom:'+p.slug);
    const shop=S.siteShopProfile?.(c),shopProducts=S.siteShopProducts?.(c)||[],shopPolicies=S.siteShopPolicies?.(c)||[];
    const digitalDefault=c.siteStarter==='pearl-glass-studio'?'pearl':c.siteStarter==='pastel-glass-shop'?'vision':'';
    const digitalChoice=c.siteDigitalComposition??digitalDefault;
    const digitalLook=shop?.key==='digital'&&['pearl','vision','citrus'].includes(digitalChoice)?digitalChoice:'';
    const openProduct=shopProducts.find(p=>p.page===page),openShopPolicy=shopPolicies.find(p=>p.page===page);
    const css = `:root{--p:${pal.p};--a:${pal.a};--d:${pal.d};--s:${pal.s};--bg:${bg};--ink:${ink};--muted:${muted};--card:${card};--accent-ink:${accentInk};--accent-on-white:${accentOnWhite};--cta-dark:${ctaDark};--h:'${f.h}',Georgia,serif;--b:'${f.b}',system-ui,sans-serif}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 var(--b)}img{max-width:100%;display:block}a{color:inherit}
.wrap{width:min(1200px,100% - 40px);margin:auto}h1,h2,h3{font-family:var(--h);font-weight:${f.hw};line-height:1.08;margin:0 0 .4em${f.upper ? ';text-transform:uppercase' : ''}}h1{font-size:clamp(2.4rem,5.5vw,4.6rem)}h2{font-size:clamp(1.8rem,3.6vw,3rem)}h3{font-size:1.3rem}
.eyebrow{font-weight:700;font-size:.78rem;letter-spacing:.18em;text-transform:uppercase;color:var(--accent-ink)}p{color:var(--muted);margin:0 0 1em}
nav{position:sticky;top:0;z-index:5;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(10px);border-bottom:1px solid color-mix(in srgb,var(--ink) 8%,transparent)}
nav .wrap{display:flex;align-items:center;gap:24px;height:72px}.brand{display:flex;gap:10px;align-items:center;font-family:var(--h);font-weight:${f.hw};font-size:1.25rem;text-decoration:none}.brand .ic{width:34px;height:34px;padding:6px;border-radius:10px;background:var(--p)}
nav ul{display:flex;gap:26px;list-style:none;margin:0 0 0 auto;padding:0}nav ul a{text-decoration:none;font-weight:600;font-size:.95rem;opacity:.8}nav ul a:hover{opacity:1}
nav .btn{margin-left:auto}nav ul+.btn{margin-left:0}.btn{display:inline-flex;align-items:center;gap:8px;background:var(--p);color:${filledInk(pal.p)};padding:14px 26px;border-radius:999px;font-weight:700;text-decoration:none;border:0;cursor:pointer;font:700 1rem var(--b);box-shadow:0 10px 24px color-mix(in srgb,var(--p) 30%,transparent);transition:transform .2s}.btn:hover{transform:translateY(-2px)}.btn.ghost{background:transparent;color:var(--ink);box-shadow:none;border:1.5px solid color-mix(in srgb,var(--ink) 25%,transparent)}
.hero{padding:clamp(48px,8vw,110px) 0;display:grid;gap:56px;align-items:center;${centered ? 'text-align:center' : 'grid-template-columns:1.05fr 1fr'}}.hero p{font-size:1.15rem;max-width:560px${centered ? ';margin-inline:auto' : ''}}.hero .actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:28px${centered ? ';justify-content:center' : ''}}
.proof{margin-top:22px;font-size:.92rem;color:var(--muted)}.proof b{color:var(--a)}
.hero-media{border-radius:32px;overflow:hidden;aspect-ratio:${centered ? '21/9' : '5/5.2'};box-shadow:0 30px 70px color-mix(in srgb,var(--d) 22%,transparent)}.hero-media img{width:100%;height:100%;object-fit:cover}
.hero.editorial-poster{gap:clamp(24px,5vw,72px)}.hero.editorial-poster h1{font-family:Impact,'Arial Narrow',sans-serif;font-size:clamp(3.2rem,8vw,8.8rem);line-height:.88;letter-spacing:-.018em;text-transform:uppercase;overflow-wrap:anywhere}.hero.editorial-poster .hero-media{border-radius:8px;box-shadow:none}.hero-price{font-size:1.2rem;font-weight:750;color:var(--ink)}
.art{position:relative;width:100%;height:100%;min-height:260px;background:linear-gradient(140deg,var(--s),color-mix(in srgb,var(--p) 55%,white));overflow:hidden}.art .orb{position:absolute;width:52%;aspect-ratio:1;right:12%;top:22%;border-radius:50%;background:linear-gradient(135deg,color-mix(in srgb,var(--p) 75%,white),var(--p));box-shadow:0 30px 60px color-mix(in srgb,var(--d) 30%,transparent)}.art .tile{position:absolute;left:10%;top:12%;width:26%;aspect-ratio:1;border-radius:24%;background:linear-gradient(160deg,color-mix(in srgb,var(--a) 70%,white),var(--a));transform:rotate(-10deg);display:grid;place-items:center;box-shadow:0 18px 40px color-mix(in srgb,var(--d) 22%,transparent)}.art .tile .ic{width:58%}.art .dot{position:absolute;width:16%;aspect-ratio:1;border-radius:50%;left:22%;bottom:14%;background:linear-gradient(120deg,#fff,var(--s))}
.logos{border-block:1px solid color-mix(in srgb,var(--ink) 8%,transparent);background:var(--card)}.logos .wrap{display:flex;justify-content:space-around;flex-wrap:wrap;gap:20px;padding:26px 0;font-family:var(--h);font-size:1.3rem;opacity:.55}
section{padding:clamp(56px,8vw,100px) 0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:24px;margin-top:40px}
.card{background:var(--card);border-radius:26px;padding:32px;box-shadow:0 14px 40px color-mix(in srgb,var(--d) ${dark ? 0 : 8}%,transparent);border:1px solid color-mix(in srgb,var(--ink) 6%,transparent)}.card .badge{width:72px;height:72px;border-radius:22px;background:linear-gradient(150deg,color-mix(in srgb,var(--p) 72%,white),color-mix(in srgb,var(--p) 88%,black));display:grid;place-items:center;margin-bottom:22px;box-shadow:0 6px 0 color-mix(in srgb,var(--p) 62%,black),0 18px 34px color-mix(in srgb,var(--d) 28%,transparent),inset 0 2px 0 rgba(255,255,255,.35)}.card .badge .ic{width:70%}
.about{display:grid;grid-template-columns:1fr 1.1fr;gap:64px;align-items:center}.about .media{border-radius:30px;overflow:hidden;aspect-ratio:6/5}.about .media img{width:100%;height:100%;object-fit:cover}
.stats{display:flex;gap:38px;margin-top:26px;flex-wrap:wrap}.stats b{display:block;font-family:var(--h);font-size:2.2rem;color:var(--p)}.stats span{font-size:.9rem;color:var(--muted)}
.quotes .card blockquote{margin:0 0 18px;font-family:var(--h);font-size:1.25rem;line-height:1.4;color:var(--ink)}.quotes cite{font-style:normal;font-weight:700;font-size:.92rem}
.price{display:flex;flex-direction:column;gap:8px}.price .amt{font-family:var(--h);font-size:2.6rem;color:var(--ink)}.price.hl{background:var(--p);color:${filledInk(pal.p)};transform:translateY(-10px)}.price.hl p,.price.hl .amt,.price.hl h3{color:inherit}.price.hl .btn{background:#fff;color:var(--accent-on-white)}.price ul{padding-left:18px;color:inherit;opacity:.85;margin:6px 0 18px}
details{background:var(--card);border-radius:18px;padding:20px 24px;margin-top:12px;border:1px solid color-mix(in srgb,var(--ink) 7%,transparent)}summary{font-weight:700;cursor:pointer}details p{margin:12px 0 0}
.contact{display:grid;grid-template-columns:1fr 1.15fr;gap:56px}.info{list-style:none;padding:0;margin:26px 0 0;display:grid;gap:16px}.info li{display:flex;gap:14px;align-items:center;font-weight:600}.info .ic{width:44px;height:44px;padding:10px;border-radius:12px;background:var(--s)}
form{display:grid;gap:14px}label{display:grid;gap:6px;font-weight:600;font-size:.92rem}input,textarea{font:inherit;padding:14px 16px;border-radius:14px;border:1.5px solid color-mix(in srgb,var(--ink) 14%,transparent);background:var(--bg);color:var(--ink)}textarea{min-height:140px}
footer{background:${dark ? '#000' : pal.d};color:#fff;padding:44px 0}footer .wrap{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap}footer p,footer a{color:#fff;opacity:.75;text-decoration:none}
@media (max-width:860px){nav .wrap{gap:12px}nav ul{gap:16px;overflow-x:auto;white-space:nowrap;font-size:.85rem;scrollbar-width:none}nav .btn{display:none}.hero,.about,.contact{grid-template-columns:1fr}.price.hl{transform:none}}
@media (prefers-reduced-motion:reduce){*{transition:none!important;scroll-behavior:auto!important}}`;
    const faq=Array.isArray(c.siteFaqs)?c.siteFaqs.slice(0,20).map(p=>[String(p.q||'').trim(),String(p.a||'').trim()]).filter(([q,a])=>q&&a):[];
    const commerce=commerceOn(c), cartProducts=checkoutProducts(c), currency=currencyOf(c);
    const wa=String(c.siteWhatsApp||'').trim().replace(/[+() .-]/g,'');
    const script=commerce?cartScript(cartProducts,currency,/^[1-9]\d{7,14}$/.test(wa)?wa:''):'';
    const extraCss = `.page-hero{padding:clamp(56px,8vw,100px) 0 30px;text-align:center}.page-hero p{max-width:640px;margin:0 auto;font-size:1.15rem}
.values .card{text-align:left}.team{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:24px;margin-top:40px}.member{text-align:center}.avatar{width:120px;height:120px;border-radius:50%;margin:0 auto 16px;display:grid;place-items:center;font:700 2rem var(--h);color:#fff;background:linear-gradient(135deg,color-mix(in srgb,var(--p) 70%,white),var(--p));box-shadow:0 14px 30px color-mix(in srgb,var(--d) 22%,transparent)}
.cta-band{background:linear-gradient(135deg,var(--cta-dark),#172127);color:#fff;border-radius:32px;padding:clamp(36px,6vw,64px);display:flex;justify-content:space-between;align-items:center;gap:24px;flex-wrap:wrap}.cta-band h2,.cta-band p{color:#fff;margin:0}.cta-band .btn{background:#fff;color:var(--accent-on-white)}
.map{border-radius:28px;min-height:280px;background:linear-gradient(135deg,var(--s),color-mix(in srgb,var(--p) 30%,white));position:relative;overflow:hidden}.map::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,transparent 0 38px,color-mix(in srgb,var(--p) 18%,transparent) 38px 40px),repeating-linear-gradient(90deg,transparent 0 38px,color-mix(in srgb,var(--p) 18%,transparent) 38px 40px)}.map .pin{position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);width:64px}
.hours{display:grid;gap:8px;margin-top:18px}.hours div{display:flex;justify-content:space-between;border-bottom:1px dashed color-mix(in srgb,var(--ink) 15%,transparent);padding-bottom:6px}
nav ul a.on{opacity:1;color:var(--p)}
.products{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:22px;margin-top:36px}.product{background:var(--card);border-radius:24px;overflow:hidden;border:1px solid color-mix(in srgb,var(--ink) 7%,transparent);display:flex;flex-direction:column}.product .pimg{aspect-ratio:4/3;overflow:hidden}.product .pimg img,.product .pimg .art{width:100%;height:100%;min-height:0;object-fit:cover}.product .pbody{padding:18px 20px 22px;display:grid;gap:6px}.product .pprice{font:800 1.25rem var(--b);color:var(--ink);font-variant-numeric:tabular-nums;letter-spacing:.005em}.product .old{text-decoration:line-through;color:var(--muted);font-size:.95rem;margin-left:8px}
@media (max-width:860px){${v === 1 ? '.grid,.products{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:14px;padding-bottom:8px}.grid>*,.products>*{flex:0 0 78%;scroll-snap-align:start}' : v === 2 ? '.grid,.products{grid-template-columns:1fr 1fr;gap:12px}.card{padding:18px}.product .pbody{padding:12px}h1{font-size:2.1rem}' : '.grid,.products{grid-template-columns:1fr}'}}`;
    const imageShape=['rounded','curved','square'].includes(c.siteImageShape)?c.siteImageShape:'';
    const imageEdges=imageShape&&`.hero:not(.hero-overlay) .hero-media,.about .media,.product .pimg,.work-gallery img{border-radius:${({rounded:'24px',curved:'32px 5px 32px 5px',square:'0'})[imageShape]};clip-path:none;overflow:hidden}`;
    const themeColors=({
      'pearl-prism':{p:'#3a4f94',a:'#9275c0',d:'#292b40',s:'#ece2fa',bg:'#fbf8f4',ink:'#242736',muted:'#4c4f63',line:'#d8d4e6'},
      'glacier-lilac':{p:'#2c5887',a:'#8055a9',d:'#242d46',s:'#e0e6fa',bg:'#f5f8ff',ink:'#1d2940',muted:'#44536d',line:'#ced8eb'},
      'citrus-paper':{p:'#df701e',a:'#a65b29',d:'#382a24',s:'#ffe1be',bg:'#fbf7ef',ink:'#2f241e',muted:'#604e45',line:'#e4d5c8'},
      'colour-cut':{p:'#b72720',a:'#ffb92b',d:'#211818',s:'#ffecbe',bg:'#fff6e5',ink:'#251717',muted:'#69433c',line:'#412a26'}, 'amber-emerald':{p:'#14564a',a:'#d49750',d:'#232a24',s:'#e0eadb',bg:'#fcf7ee',ink:'#202923',muted:'#45584d',line:'#dfd9c8'},'acid-block':{p:'#d8ed4b',a:'#2a50ae',d:'#18201f',s:'#edf6b4',bg:'#fbfbf1',ink:'#17201f',muted:'#48504a',line:'#303734'}, 'lavender-mist':{p:'#4d4073',a:'#6b5991',d:'#35294c',s:'#e3def7',bg:'#faf8fd',ink:'#282137',muted:'#564c66',line:'#dad3ea'},'warm-peach':{p:'#663c35',a:'#9c503d',d:'#432824',s:'#f3dcd4',bg:'#fff9f7',ink:'#322321',muted:'#634d48',line:'#edd7d0'}, 'ink-cream':{p:'#4b3228',a:'#9b4f36',d:'#352822',s:'#eee1cb',bg:'#fbf5e9',ink:'#32251e',muted:'#604b42',line:'#dfd0b8'}, 'cool-slate':{p:'#214667',a:'#42718b',d:'#192f48',s:'#dcebf2',bg:'#f2f7fa',ink:'#182e44',muted:'#3f5870',line:'#cbdce7'} })[c.siteTheme];
    const theme=c.siteTheme==='sea-sun'?`:root{--p:#0e6457;--a:#e8bd46;--d:#143b36;--s:#d7eee5;--bg:#f5faf6;--ink:#162f2a;--muted:#3d5b52;--card:#ffffff;--line:#cce2d7}.site-nav{background:#f6fbf8}.site-nav .btn:not(.ghost),.actions .btn:not(.ghost),.product .btn,.catalog-product .btn{background:#0e6457;color:#fff;box-shadow:none}.eyebrow{color:#28645a}.hero:not(.hero-overlay) .hero-media{box-shadow:0 14px 34px #185c4730}.hero .art,.about .art,.product .art{background:linear-gradient(145deg,#d7eee5 12%,#94c8b1 71%,#f2d373 100%)}.hero .art .tile,.about .art .tile,.product .art .tile{background:linear-gradient(130deg,#f6dc85,#e6b339)}.cta-band,.site-footer{background:#0c4b40;color:#fff}.cta-band .btn:not(.ghost){background:#f2cb58;color:#16342c}.site-nav ul a.on{border-bottom:2px solid #d1a83a;color:#0c4f44}`:themeColors?` :root{--p:${themeColors.p};--a:${themeColors.a};--d:${themeColors.d};--s:${themeColors.s};--bg:${themeColors.bg};--ink:${themeColors.ink};--muted:${themeColors.muted};--card:#fff;--line:${themeColors.line}}.site-nav{background:${themeColors.bg}}.site-nav .btn:not(.ghost),.actions .btn:not(.ghost),.product .btn,.catalog-product .btn{background:${themeColors.p};color:${filledInk(themeColors.p)};box-shadow:none}.eyebrow{color:${S.contrast(themeColors.p,themeColors.bg)>=4.5?themeColors.p:themeColors.ink}}.cta-band,.site-footer{background:${themeColors.d};color:#fff}.cta-band .btn:not(.ghost){background:${themeColors.s};color:${themeColors.ink}}.site-nav ul a.on{border-bottom:2px solid ${themeColors.a};color:${S.contrast(themeColors.p,themeColors.bg)>=4.5?themeColors.p:themeColors.ink}}`:'';
    const gradientTheme=({
      'pearl-prism':'radial-gradient(ellipse at 16% 6%,#fffdf6 5%,transparent 62%),linear-gradient(139deg,#fcf7ec,#ece2fc 52%,#cce5fa)',
      'glacier-lilac':'radial-gradient(ellipse at 82% 8%,#cfeef4 4%,transparent 63%),linear-gradient(146deg,#f5f8ff,#d4e7fa 46%,#e8d5fb)',
      'citrus-paper':'linear-gradient(147deg,#fff8ed 8%,#fae7d1 56%,#ffcd96)',
      'lavender-mist':'linear-gradient(145deg,#f8f4ff,#dfd8f4 58%,#d5e6f0)', 'warm-peach':'linear-gradient(145deg,#fff6ee,#f4d8d4 60%,#f0dfed)' })[c.siteTheme];
    const gradientCss=gradientTheme?`.site-fluid .hero-media,.site-fluid #features .card{background:${gradientTheme}}.site-fluid #features .card{border:1px solid var(--line);border-radius:16px;box-shadow:inset 0 1px 0 #fffc,0 10px 22px #17213c10}.site-fluid #features .card:nth-child(2n){background:linear-gradient(145deg,var(--card),var(--s));}.site-fluid #features .card:nth-child(3n){background:linear-gradient(145deg,var(--card),color-mix(in srgb,var(--card) 80%,var(--a)));}.site-fluid .hero-media .art:not(.cover-sample){background:${gradientTheme}}`:'';
    const nightTheme=c.siteTheme==='night-violet'?`:root{--bg:#111119;--ink:#f5f1fa;--muted:#cec7d6;--card:#1d1b26;--p:#c9b0fb;--a:#e6a977;--d:#111119;--s:#2d243c;--line:#383143;--accent-ink:#d3befb;--accent-on-white:#211a31}.site-nav{background:#14131b}.site-fluid :is(.site-nav,.hero,.product) .btn:not(.ghost){color:#181221;background-color:var(--p)}.site-fluid .hero:not(.hero-overlay) .hero-media{border:1px solid var(--line);border-radius:12px;box-shadow:0 18px 48px #08051165}.site-fluid .hero.hero-split h1{letter-spacing:-.055em}.site-fluid .site-footer{background:#15131c;color:var(--ink)}.site-fluid .site-footer p,.site-fluid .site-footer a{color:var(--ink)}.site-fluid .art:not(.cover-sample){background:linear-gradient(144deg,#171522,#38244d)}`:'';
    const night=c.siteTheme==='night-violet',sea=c.siteTheme==='sea-sun';
    const pageSurface=night?'#111119':sea?'#f5faf6':themeColors?.bg||bg;
    const pageInk=night?'#f5f1fa':sea?'#162f2a':themeColors?.ink||ink;
    const actualAccent=night?'#c9b0fb':sea?'#0e6457':themeColors?.p||pal.p;
    const lightHeader=S.contrast(pageSurface,'#000000')>=S.contrast(pageSurface,'#ffffff');
    const depth=lightHeader?'#181c27':'#ffffff';
    const headerSurface=S.mix(pageSurface,depth,lightHeader?.075:.102);
    const headerDivider=S.mix(pageSurface,depth,lightHeader?.34:.32);
    const headerInk=S.contrast(headerSurface,pageInk)>=4.5?pageInk:filledInk(headerSurface);
    const mutedLink=S.mix(headerInk,headerSurface,.16);
    const headerLink=S.contrast(headerSurface,mutedLink)>=4.5?mutedLink:headerInk;
    const activeLink=S.contrast(headerSurface,actualAccent)>=4.5?actualAccent:headerInk;
    const brandIcon=logoSrc?`<img class="brand-logo" src="${esc(logoSrc)}" alt="">`:iconSvg(S.iconFor(`${c.brand} ${c.headline}`,c.brand),filledInk(actualAccent),pal.a,actualAccent);
    const headerTheme=`:root{--header-bg:${headerSurface};--header-line:${headerDivider};--header-ink:${headerInk};--header-link:${headerLink};--header-active:${activeLink}}
.site-fluid .site-nav{background:var(--header-bg);color:var(--header-ink);border-bottom:1px solid var(--header-line)}
.site-fluid .site-nav .brand{color:var(--header-ink)}
.site-fluid .site-nav :is(.site-menu,.site-drawer) a{color:var(--header-link);opacity:1}
.site-fluid .site-nav :is(.site-menu,.site-drawer) a.on{color:var(--header-active);border-bottom:2px solid var(--header-active)}
.site-fluid .site-nav :is(.brand,.site-menu a,.site-drawer a,.site-drawer summary):focus-visible{outline:2px solid var(--header-active);outline-offset:3px}`;
    const head = (title) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(c.description)}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="${esc(typeStyle?'https://fonts.googleapis.com/css2?family='+typeStyle.google+'&display=swap':S.GOOGLE_FONTS_URL)}"><style>${css}${extraCss}
    .site-fluid.site-card-finish-soft-depth :is(.card:not(.hl),.product){border:1px solid var(--line);background:color-mix(in srgb,var(--card) 86%,var(--s));box-shadow:5px 6px 14px color-mix(in srgb,var(--d) 12%,transparent),inset 2px 2px 4px #fff5}.site-fluid.site-card-finish-sculpted :is(.card:not(.hl),.product){border-radius:24px;background:linear-gradient(145deg,var(--card),color-mix(in srgb,var(--s) 55%,var(--card)));box-shadow:0 12px 28px color-mix(in srgb,var(--d) 19%,transparent)}.site-fluid.site-button-clay :is(.hero .btn:not(.ghost),.site-nav .btn){border-radius:14px;box-shadow:0 4px 0 color-mix(in srgb,var(--p) 70%,var(--d))}.site-fluid.site-button-quiet :is(.hero .btn:not(.ghost),.site-nav .btn){border-radius:5px;box-shadow:none}.site-role .hero-media{background:var(--s);box-shadow:none}.site-role .hero .art{background:var(--s)}.site-role .hero-media img{object-position:center 30%}.site-role .role-work{padding-top:18px}.site-role .hero:not(.hero-overlay) .actions .ghost{display:none}.site-role figure{margin:0}.role-work-images figure img{object-fit:contain;background:var(--s)}.role-work-notes{grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))}.site-role-layout-1 .role-work-notes .card{border-radius:4px;box-shadow:none}.site-role-layout-2 .role-work-notes .card:first-child{grid-column:1/-1;border-inline-start:4px solid var(--p)}.site-role-layout-2 .role-work-images figure:first-child{grid-column:1/-1}.site-role-layout-2 .role-work-images figure:first-child img{aspect-ratio:2.5/1}.site-role-layout-2 .hero-catalog .hero-media{clip-path:none;border-radius:28px 5px 28px 5px}.site-role .hero-media img.profile-photo{object-position:center 28%}
    .site-role-professional .role-work-notes{display:block;max-width:710px;margin-inline:auto}.site-role-professional .role-work-notes article + article{margin-top:12px}.site-role-model .hero .hero-media:has(img){max-width:630px;width:100%;margin-inline:auto}.site-role-model .hero .hero-media img{max-height:570px;object-fit:contain}.site-role-artist .role-work-images .card{background:transparent;border-color:transparent;box-shadow:none}.site-role-photographer .role-work-images{gap:clamp(12px,2vw,32px)}.site-role-designer .role-work-notes article:first-child{border-inline-start:4px solid var(--p)}
    @media(min-width:781px){.site-role-layout-1 .site-nav>.wrap{display:flex;justify-content:space-between}.site-role-layout-1 nav ul.site-menu{margin-inline:auto}.site-role-layout-2 .nav-catalog>.wrap{height:auto;padding-block:10px}.site-role-layout-2 .nav-catalog ul.site-menu{justify-content:flex-start}}
    .portfolio-look-ink .hero.hero-split{gap:clamp(20px,5vw,72px);grid-template-columns:.87fr 1.13fr}.portfolio-look-ink .hero h1{font-weight:700;letter-spacing:-.042em;max-width:11ch}.portfolio-look-ink #features .grid{gap:0}.portfolio-look-ink #features .card{box-shadow:none;border:0;border-block-start:1px solid var(--line);border-radius:0}
    .portfolio-look-gallery .hero.hero-editorial{gap:22px}.portfolio-look-gallery .hero h1{font-weight:700;letter-spacing:-.057em}.portfolio-look-gallery #features .card{box-shadow:none;background:transparent;border:1px solid var(--line);border-radius:0}.portfolio-look-gallery #features .card .badge{display:none}
    .portfolio-look-bold .hero h1{font-weight:800;letter-spacing:-.058em;max-width:10ch}.portfolio-look-bold #features .grid>.card:first-child{grid-column:1/-1;border-inline-start:5px solid var(--p)}.portfolio-look-bold #features .card{border-radius:8px}.portfolio-look-bold .hero.hero-catalog{gap:clamp(18px,5vw,56px)}
    .site-fluid:is(.portfolio-look-ink,.portfolio-look-gallery,.portfolio-look-bold) .hero:not(.hero-overlay) .hero-media{border-radius:7px;box-shadow:none;clip-path:none;overflow:hidden}
    @media(max-width:780px){.portfolio-look-ink .hero.hero-split,.portfolio-look-bold .hero.hero-catalog{grid-template-columns:minmax(0,1fr);gap:18px}.site-fluid:is(.portfolio-look-ink,.portfolio-look-gallery,.portfolio-look-bold) .hero:not(.hero-overlay) .hero-media{aspect-ratio:4/3}.site-fluid:is(.portfolio-look-ink,.portfolio-look-gallery,.portfolio-look-bold) .hero .art{min-height:0}.portfolio-look-bold .hero-catalog .catalog-rail{grid-row:1}.portfolio-look-gallery .hero.hero-editorial{gap:16px}}
    .nav-centered>.wrap{display:grid;grid-template-columns:1fr auto 1fr}.nav-centered .brand{justify-self:start}.nav-centered .btn{justify-self:end}.nav-centered ul{justify-content:center}.nav-catalog>.wrap{display:grid;grid-template-columns:1fr auto;gap:6px 20px}.nav-catalog ul{grid-column:1/-1;grid-row:2;border-top:1px solid var(--line);padding:10px 0;justify-content:flex-start}.nav-catalog .btn{grid-column:2;grid-row:1}
    .products-centered .product .pimg{aspect-ratio:1/1}.products-centered .product .pbody{text-align:center}.products-catalog .product{display:grid;grid-template-columns:minmax(100px,1fr) minmax(0,1fr);align-items:center}.products-catalog .product .pimg{aspect-ratio:1/1}
    @media(max-width:680px){.nav-centered>.wrap,.nav-catalog>.wrap{grid-template-columns:minmax(0,1fr) auto}.nav-centered ul,.nav-catalog ul{display:flex;grid-column:1/-1;grid-row:2;justify-content:flex-start;max-width:100%;gap:12px;overflow:auto}.nav-centered .btn,.nav-catalog .btn{grid-column:2;grid-row:1}.products-catalog .product{grid-template-columns:1fr}.products-catalog .pbody{min-width:0}}

    .brand-logo{width:auto;height:36px;max-width:120px;object-fit:contain;vertical-align:middle}.site-footer-logo{display:flex;gap:10px;align-items:center}.site-footer-logo .brand-logo{height:26px;max-width:96px}
    .hero.hero-editorial{display:flex;flex-direction:column;align-items:stretch;gap:30px}.hero-editorial .hero-media{aspect-ratio:2.75/1;border-radius:8px}.hero-editorial .editorial-intro{max-width:70ch;margin-inline:auto;text-align:center}.hero-editorial .actions{justify-content:center}
    .hero.hero-catalog{grid-template-columns:minmax(0,1fr) minmax(260px,1fr);gap:24px}.hero-catalog .catalog-rail{display:grid;gap:10px}.hero-catalog .hero-media{aspect-ratio:4/3;clip-path:polygon(0 0,92% 0,100% 12%,100% 100%,0 100%)}.hero-catalog .catalog-product{padding:16px 20px;display:grid;grid-template-columns:1fr auto;align-items:center;border:1px solid currentColor;border-radius:12px}
    .site-shape-square .card,.site-shape-square .product{border-radius:4px}.site-shape-cut .card,.site-shape-cut .product{border-radius:0 20px 0 20px}.site-shape-soft .card,.site-shape-soft .product{border-radius:28px}
    .nav-centered .brand{order:1}.nav-centered .wrap>ul{order:2}.nav-catalog .wrap>ul{padding-left:0}
    @media(max-width:680px){.hero.hero-catalog{grid-template-columns:minmax(0,1fr)}.hero-catalog .catalog-rail{grid-row:1}.hero-editorial .hero-media{aspect-ratio:1.65/1}.hero-catalog .catalog-product{grid-template-columns:1fr;gap:6px}.brand-logo{max-width:84px;height:30px}.hero.hero-editorial{gap:18px}}

    .hero.no-hero-media{grid-template-columns:minmax(0,1fr)}.hero.no-hero-media .catalog-rail:empty{display:none}.about:not(:has(.media)){grid-template-columns:minmax(0,1fr)}
    .products.site-display-feature-first .product:first-child{grid-column:1/-1}.products.site-display-details-first .product .pbody{order:-1}.products.site-display-slides{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:22px;padding-bottom:10px}.site-display-slides .product{flex:0 0 min(78%,420px);scroll-snap-align:start}.product:not(:has(.pimg)){display:flex}
    .hero-frame-soft .hero-media{border-radius:38px;clip-path:none}.hero-frame-abstract .hero-media{border-radius:58% 42% 35% 65% / 49% 40% 60% 51%;clip-path:none}.hero-frame-full .hero-media{border-radius:0;clip-path:none;aspect-ratio:auto}.hero-frame-full .hero-media img{display:block;width:100%;height:auto;object-fit:contain}.work-gallery .grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))}.work-gallery .card{padding:12px;overflow:hidden}.work-gallery img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:14px}
    @media(max-width:540px){.site-fluid .grid,.site-fluid .products:not(.site-display-slides){display:grid;grid-template-columns:minmax(0,1fr);gap:14px;overflow:visible;scroll-snap-type:none;padding-bottom:0}.site-fluid .grid>*,.site-fluid .products:not(.site-display-slides)>*{min-width:0;max-width:100%;overflow-wrap:anywhere}}

    .site-direction-quiet-portfolio #features .card{border:1px solid var(--line);box-shadow:none}.site-direction-quiet-portfolio #features .badge{transform:scale(.84);transform-origin:left center}.site-direction-quiet-portfolio .hero h1{font-weight:650}
    .site-direction-warm-editorial .hero:not(.hero-overlay) .hero-media{border-radius:28px;box-shadow:0 16px 38px color-mix(in srgb,var(--d) 14%,transparent)}.site-direction-warm-editorial #features .card{background:color-mix(in srgb,var(--card) 94%,var(--a));border:1px solid var(--line);box-shadow:none}
    .site-direction-studio-editorial #features .card{border:1px solid var(--line);box-shadow:none}.site-direction-studio-editorial #features .card h3{letter-spacing:-.015em}.site-direction-studio-editorial .hero h1{text-wrap:balance}
    .site-direction-product-showcase #shop .product{min-width:0;overflow:hidden;box-shadow:none;border:1px solid var(--line)}.site-direction-product-showcase #shop .pimg{aspect-ratio:4/3;height:auto;background:color-mix(in srgb,var(--bg) 94%,var(--a));display:grid;place-items:center}.site-direction-product-showcase #shop .pimg img{width:100%;height:100%;object-fit:contain;object-position:center}.site-direction-product-showcase #shop .pbody{width:100%;display:flex;flex-direction:column;align-items:flex-start;gap:6px}.site-direction-product-showcase #shop .pbody p{margin:0}.site-direction-product-showcase #shop .pbody .btn{margin-top:auto}
    .site-direction-soft-clay .card,.site-direction-soft-clay .product{border-radius:22px;border:1px solid color-mix(in srgb,var(--line) 75%,var(--p));background:linear-gradient(145deg,var(--card),color-mix(in srgb,var(--card) 90%,var(--s)));box-shadow:0 8px 24px color-mix(in srgb,var(--d) 12%,transparent)}
    @media(min-width:781px){.site-direction-quiet-portfolio .site-nav>.wrap{display:flex;gap:12px}.site-direction-quiet-portfolio .site-nav ul.site-menu{margin-inline-start:auto;gap:14px}.site-direction-warm-editorial .site-nav ul.site-menu a{border-radius:100px;padding:7px 10px;background:color-mix(in srgb,var(--bg) 85%,var(--a))}.site-direction-studio-editorial .site-nav>.wrap{display:flex;justify-content:space-between}.site-direction-studio-editorial .site-nav ul.site-menu{margin-inline-start:auto;gap:22px}.site-direction-product-showcase .site-nav ul.site-menu a[href$="#shop"]{font-weight:850;border-bottom:2px solid var(--a)}}
    @media(min-width:840px){.site-direction-studio-editorial #features .grid{grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch}}
    @media(min-width:390px) and (max-width:540px){.site-fluid.site-direction-product-showcase .products:not(.site-display-slides){grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.site-direction-product-showcase #shop .pbody{padding:10px}.site-direction-product-showcase #shop .pbody .btn{padding:8px 10px;font-size:.8rem;max-width:100%;white-space:normal;text-align:center}}
.work-gallery figure{margin:0;min-width:0}.work-gallery .grid,.personal-neutral{max-width:100%;min-width:0}.personal-neutral{display:grid;place-items:center;color:var(--p)}.personal-neutral svg{width:min(76%,30rem);height:auto}.profile-photo{object-position:50% 35%}.social-links{display:flex;gap:8px;align-items:center}.social-links a{display:grid;place-items:center;min-width:36px;min-height:36px;border:1px solid #fff7;border-radius:50%;font-weight:700}
    .site-nav{box-shadow:0 5px 14px #10182811}.site-nav .wrap{min-width:0}.site-nav .brand{min-width:0;gap:8px}.site-nav .brand span{overflow:hidden;text-overflow:ellipsis;max-width:100%}.site-nav ul.site-menu{flex-wrap:wrap;justify-content:center;gap:clamp(8px,1.55vw,20px);overflow:visible;white-space:normal;margin:0;padding-inline:0;font-size:clamp(.74rem,1.32vw,.94rem)}.site-nav .btn{font-size:.84rem;white-space:nowrap}.site-drawer{display:none}.site-menu-font-editorial .site-menu,.site-menu-font-editorial .site-drawer{font-family:var(--h)}.site-menu-font-classic .site-menu,.site-menu-font-classic .site-drawer{font-family:Georgia,serif}.site-menu-font-modern .site-menu,.site-menu-font-modern .site-drawer{font-family:var(--b)}
    .site-card-size-compact .card{padding:16px}.site-card-size-compact .product .pbody{padding:12px}.site-card-size-compact .product .pimg{aspect-ratio:16/9}.site-card-size-compact .card .badge{width:48px;height:48px;margin-bottom:10px}
    .hero.hero-overlay{min-height:340px;position:relative;display:grid;grid-template-columns:minmax(0,1fr);isolation:isolate;align-items:end;overflow:hidden;border-radius:24px;margin-top:18px;margin-bottom:22px}.hero-overlay .hero-media{position:absolute;inset:0;aspect-ratio:auto;border-radius:inherit;clip-path:none;z-index:-2}.hero-overlay:after{position:absolute;inset:0;content:"";background:linear-gradient(90deg,#101722ed,#1017223d);z-index:-1}.hero-overlay .overlay-copy{padding:clamp(16px,4vw,58px);max-width:42rem}.hero-overlay h1,.hero-overlay p,.hero-overlay .eyebrow,.hero-overlay .ghost{color:white}
    .site-footer .wrap{display:block}.site-footer-main{display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:18px 28px}.site-footer-logo{margin:0;font-size:1.12rem;opacity:1}.site-footer-note{margin:.45rem 0 0;max-width:40ch}.site-footer-nav{display:flex;flex-wrap:wrap;gap:8px 16px;font-size:.88rem}.site-footer-links,.site-footer-contact{min-width:0;display:grid;gap:7px;font-size:.84rem}.site-footer-contact a{overflow-wrap:anywhere}.site-footer-legal{display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px 14px;font-size:.75rem;border-top:1px solid #fff4;margin:22px 0 0;padding-top:12px}.site-footer .social-links{flex-wrap:wrap}.site-footer .social-links a{background:linear-gradient(160deg,#fff3,#0003);box-shadow:0 4px 0 #0004,inset 0 1px 1px #fff5;opacity:1}
    @media(max-width:780px){.wrap{width:calc(100% - 28px)}.site-nav>.wrap{padding-inline:2px;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:7px 10px}.site-nav .brand{grid-column:1;grid-row:1;min-width:0;font-size:.98rem}.site-nav>.wrap>.btn{grid-column:2;grid-row:1;display:inline-flex;padding:7px 9px;font-size:.71rem}.site-nav ul.site-menu{grid-row:2;grid-column:1/-1;justify-content:flex-start;padding:5px 0;line-height:1.35}.site-nav-single-cta>.wrap>.btn{display:none}.site-nav-hamburger ul.site-menu{display:none}.site-nav-hamburger .site-drawer{display:block;grid-column:1/-1;margin:0;padding:0;border:0;background:none;min-width:0}.site-drawer summary{display:inline-flex;gap:6px;align-items:center;border-radius:8px;background:var(--card);padding:7px 9px;font-size:.76rem;list-style:none}.site-drawer summary::-webkit-details-marker{display:none}.site-drawer ul{display:flex;flex-wrap:wrap;gap:8px 14px;overflow:visible;white-space:normal;margin:6px 0 0;padding:0 0 8px;font-size:.8rem}.site-footer-main{gap:16px}.site-footer-nav{min-width:0}.site-footer{padding:26px 0}.hero{gap:clamp(14px,4vw,35px);min-width:0}.hero h1{overflow-wrap:anywhere}.hero-overlay:after{background:linear-gradient(8deg,#101722f8,#10172268)}.hero-overlay{min-height:300px}.grid,.products{max-width:100%;min-width:0}.site-card-size-compact .grid{gap:9px}.site-card-size-compact .card{padding:12px}.hero-media{min-width:0}}
    .site-nav>.wrap{height:auto;min-height:72px;padding-block:7px}.site-nav .brand span,.site-nav li a{overflow-wrap:anywhere}.site-nav ul.site-menu>li{min-width:0}
    .site-footer .wrap{max-width:1200px}.site-footer-main{gap:18px clamp(14px,3vw,36px)}.site-footer-main>div:first-child{flex:1 1 170px;min-width:0}.site-footer-logo strong,.site-footer-note,.site-footer-legal a{overflow-wrap:anywhere}.site-footer-nav{gap:8px 14px;justify-content:flex-start}.site-footer-links b,.site-footer-contact b{line-height:1.4}.site-footer-legal{justify-content:space-between;text-align:start}.site-footer-legal>div{display:flex;gap:8px 14px;flex-wrap:wrap}
    .site-custom-content{padding-top:clamp(18px,4vw,36px);max-width:72ch}.site-custom-content p{white-space:pre-line;overflow-wrap:anywhere}.site-custom-page h1{overflow-wrap:anywhere}
    @media(max-width:780px){.site-nav>.wrap{min-height:0;padding-block:6px;column-gap:8px}.site-nav .brand{min-block-size:36px}.site-nav-hamburger .site-drawer{grid-column:1/-1;grid-row:2;min-width:0;border-top:1px solid var(--line)}.site-nav-hamburger .site-drawer:not([open])>ul{display:none}.site-nav-hamburger .site-drawer summary{min-height:44px;padding:6px 10px;margin:2px 0 0}.site-nav-hamburger .site-drawer ul{gap:3px 10px;padding:4px 0 8px;margin:0}.site-nav-hamburger .site-drawer li{min-width:0}.site-nav-hamburger .site-drawer a{display:flex;align-items:center;padding:4px;min-height:40px;line-height:1.35}.site-footer-main{display:grid;grid-template-columns:minmax(0,1fr);gap:15px;justify-items:start}.site-footer-nav{display:flex;flex-wrap:wrap;margin:0}.site-footer-legal{margin-top:16px;gap:7px 12px}}
    .site-fluid.site-button-gloss :is(.hero .btn:not(.ghost),.site-nav .btn,.product .btn,.catalog-product .btn){background-image:linear-gradient(180deg,#ffffff32 0%,#ffffff12 2px,transparent 6px,transparent calc(100% - 5px),#00000020)!important}
    .site-fluid.hero-focal-center .hero-media>img{object-position:50% 50%}.site-fluid.hero-focal-upper .hero-media>img{object-position:50% 22%}.site-fluid.hero-focal-left .hero-media>img{object-position:23% 50%}.site-fluid.hero-focal-right .hero-media>img{object-position:77% 50%}
    [hidden]{display:none!important}.site-depth-raised .card,.site-depth-raised .product{box-shadow:0 18px 42px color-mix(in srgb,var(--ink) 16%,transparent)}.site-depth-lite .card,.site-depth-lite .product{box-shadow:0 8px 20px color-mix(in srgb,var(--ink) 8%,transparent)}.cart-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid #bebebe}.cart-row button{font:inherit}
    .starter-artwork{display:grid;width:100%;height:100%;min-height:105px;place-items:center;color:var(--p);position:relative;padding:6px 8px 24px;background:var(--card);background:linear-gradient(155deg,var(--card),var(--s))}.starter-artwork svg{width:min(76%,220px);height:100%;max-height:165px}.starter-artwork span{position:absolute;bottom:6px;left:8px;right:8px;text-align:center;font:650 .74rem/1.35 var(--b);color:var(--ink)}
    .site-starter-freelancer .hero.hero-split .hero-media:has(>img){outline:1px solid var(--line);outline-offset:4px;box-shadow:8px 9px 0 color-mix(in srgb,var(--s) 75%,var(--a))}.site-starter-freelancer.hero-focal-auto .hero.hero-split .hero-media:has(>img) img{object-position:50% 31%}
    .site-starter-restaurant #shop .product:first-child .pimg{aspect-ratio:2/1}.site-starter-restaurant .product .btn,.site-starter-restaurant .actions .btn{border-radius:12px}
    .site-starter-skincare #shop .product .pimg{aspect-ratio:1.4}.site-starter-skincare #shop .product .pbody{border-bottom:1px solid var(--line)}
    .site-starter-furniture #shop .product .pimg{aspect-ratio:1.33}.site-starter-furniture #shop .product,.site-starter-furniture #features .card{border-radius:14px}
    .cover-fallback{display:grid;place-items:center;min-height:0;color:var(--p);background:var(--s);background:linear-gradient(145deg,var(--card),var(--s))}.cover-fallback svg{width:min(78%,30rem);max-height:88%;height:auto}.cover-fallback-1{background:var(--s);background:linear-gradient(110deg,var(--s),var(--card),var(--s))}.cover-fallback-2{background:var(--s);background:linear-gradient(155deg,var(--s),var(--card) 70%)}
    .site-fluid.site-card-finish-solid :is(.card:not(.hl),.product,.catalog-product){background:var(--card);box-shadow:none;border-color:var(--line)}
    .site-fluid.site-card-finish-clay :is(.card:not(.hl),.product,.catalog-product){background:var(--card);background:linear-gradient(150deg,var(--card),color-mix(in srgb,var(--card) 94%,var(--s)));border-color:var(--line);box-shadow:inset 0 1px 0 #fff2,0 7px 20px #00000018}
    .site-fluid.site-card-finish-gloss :is(.card:not(.hl),.product,.catalog-product){background:var(--card);background:linear-gradient(146deg,var(--card) 15%,color-mix(in srgb,var(--card) 95%,var(--p)) 52%,color-mix(in srgb,var(--card) 91%,var(--a)));border-color:var(--line);box-shadow:inset 0 1px 0 #fff3,0 5px 16px #00000016}
    .site-fluid.site-card-finish-pinned :is(.card:not(.hl),.product,.catalog-product){background:var(--card);background:linear-gradient(var(--a),var(--a)) no-repeat top 0 left 18px / 22px 3px,var(--card);border-color:var(--line)}
    .site-fluid.site-card-finish-liquid-glass :is(#features .card,.role-work .card,.product){color:var(--ink);background:var(--card);border:1px solid color-mix(in srgb,var(--ink) 24%,transparent);border-radius:22px;box-shadow:inset 0 1px 1px #fffd,0 10px 25px #19233c20}
    @supports(backdrop-filter:blur(2px)){.site-fluid.site-card-finish-liquid-glass :is(#features .card,.role-work .card,.product){background:radial-gradient(ellipse at 20% 0%,#fff3,transparent 64%),linear-gradient(152deg,color-mix(in srgb,var(--card) 94%,var(--s)),color-mix(in srgb,var(--card) 86%,var(--a)));backdrop-filter:blur(12px) saturate(1.08);background-clip:padding-box}}
    .site-fluid.site-card-finish-glass :is(#features .card,.product){border:1px solid #ffffffb0;border-radius:18px;box-shadow:inset 0 1px 1px #fffc,0 8px 21px #48406317;background-clip:padding-box;backdrop-filter:blur(10px);color:var(--ink)}
    .site-starter-pastel-glass-shop .hero-media{border-radius:18px;box-shadow:0 20px 40px #513d6b26}.site-starter-pastel-glass-shop .hero .actions .btn{border-radius:12px}.site-starter-amber-freelancer .hero:not(.hero-overlay) .hero-media{border-radius:30px 30px 13px 13px}.site-starter-amber-freelancer .hero h1{letter-spacing:-.04em}.site-starter-amber-freelancer #features h3{font-size:1.36rem}

    .b2b-links .wrap{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);align-items:start;gap:clamp(18px,4vw,55px)}
    .b2b-links h2{max-width:14ch}.b2b-path-list{display:grid;grid-template-columns:minmax(0,1fr);margin:0;padding:0;list-style:none;min-width:0}
    .b2b-path-list a{display:flex;justify-content:space-between;gap:10px;align-items:center;text-decoration:none;padding:16px 4px;border-block-start:1px solid var(--line);font-weight:740;overflow-wrap:anywhere}
    .b2b-path-list a:hover,.b2b-path-list a:focus-visible{color:var(--accent-ink);text-decoration:underline}
    .site-starter-creative-agency .b2b-links .wrap{align-items:center}.site-starter-property-advisory .b2b-path-list{border:1px solid var(--line);border-radius:12px;padding-inline:12px}.site-starter-property-advisory .b2b-path-list li:first-child a{border-block-start:0}
    .site-starter-consultation-landing .b2b-links{background:var(--card)}.site-starter-consultation-landing .hero .actions .ghost{display:none}
    @media(max-width:780px){.b2b-links .wrap{grid-template-columns:minmax(0,1fr);gap:12px}.b2b-path-list a{padding-block:13px;min-height:44px}}
    .site-fluid.site-button-liquid-glass :is(.site-nav,.hero,.product,.catalog-product,.cta-band,.site-custom-page) .btn:not(.ghost){
      color:#192038;background:#f5f6fc;border:1px solid #697690;border-radius:999px;font-weight:800;min-block-size:42px;
      box-shadow:inset 0 1px 0 #fff,0 5px 14px #232c4b30;
    }
    @supports (backdrop-filter:blur(2px)){
      .site-fluid.site-button-liquid-glass :is(.site-nav,.hero,.product,.catalog-product,.cta-band,.site-custom-page) .btn:not(.ghost){
        background:radial-gradient(ellipse at 18% 0%,#fff 4%,transparent 55%),linear-gradient(144deg,#fbfbfff2,color-mix(in srgb,#fff 84%,var(--p)) 62%,color-mix(in srgb,#fff 83%,var(--a)));
        background-clip:padding-box;backdrop-filter:blur(10px) saturate(1.17);
      }
    }
    .site-fluid.site-button-raised-outline :is(.site-nav,.hero,.product,.catalog-product,.cta-band,.site-custom-page) .btn:not(.ghost){
      color:var(--ink);background:var(--card);border:2px solid currentColor;border-radius:9px;font-weight:820;min-block-size:42px;
      box-shadow:inset 0 1px 0 #fff7,0 4px 0 var(--ink);
    }
    .site-fluid:is(.site-button-liquid-glass,.site-button-raised-outline) .btn:not(.ghost):focus-visible{outline:2px solid currentColor;outline-offset:3px}
    .site-fluid.site-button-raised-outline .btn:not(.ghost):active{transform:translateY(2px);box-shadow:inset 0 1px 0 #fff7,0 2px 0 var(--ink)}
    .site-fluid.site-portrait-grid-portrait :is(.work-gallery,.role-work) figure.card img{width:100%;height:auto;aspect-ratio:3/4;object-fit:cover;object-position:center 35%}
    .site-fluid.site-portrait-grid-uncropped :is(.work-gallery,.role-work) figure.card img{width:100%;height:auto;aspect-ratio:auto;object-fit:contain;max-height:none}
    .site-fluid:is(.site-portrait-grid-portrait,.site-portrait-grid-uncropped) :is(.work-gallery,.role-work) .grid>figure.card{grid-column:auto;grid-row:auto;min-width:0}
    .site-layout :is(#features,.role-work) .grid{min-width:0}
    .site-layout .hero:not(.hero-overlay){display:grid;align-items:center;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-areas:"intro visual";text-align:start;min-width:0}
    .site-layout .hero:not(.hero-overlay)>div:has(>h1){grid-area:intro;min-width:0;max-width:none;text-align:start;margin:0}
    .site-layout .hero:not(.hero-overlay)>:is(.hero-media,.catalog-rail){grid-area:visual;min-width:0}
    .site-layout .hero:not(.hero-overlay) p{margin-inline:0}
    .site-layout .hero:not(.hero-overlay) .actions{justify-content:start}
    .site-layout .hero.no-hero-media:not(.hero-overlay){grid-template-columns:minmax(0,1fr);grid-template-areas:"intro"}
    .site-layout .hero.no-hero-media:not(.hero-overlay)>.catalog-rail:not(:empty){grid-area:auto}
    .site-layout .hero h1,.site-layout :is(#features,.role-work) .card{overflow-wrap:anywhere}

    .site-layout-family-editorial .hero:not(.hero-overlay){grid-template-columns:minmax(0,.92fr) minmax(0,1.08fr);gap:clamp(22px,5.6vw,84px)}
    .site-layout-family-editorial .hero h1{font-family:var(--h);font-size:clamp(2.5rem,5.55vw,5.2rem);font-weight:650;line-height:.99;letter-spacing:-.047em;max-width:12ch;text-transform:none}
    .site-layout-family-editorial:not(.hero-frame-full) .hero:not(.hero-overlay) .hero-media{aspect-ratio:5/4;border-radius:6px;box-shadow:none;clip-path:none}
    .site-layout-family-editorial :is(#features,.role-work) .grid{gap:18px}
    .site-layout-family-editorial :is(#features,.role-work) .card{box-shadow:none;border:0;border-block-start:1px solid var(--line);border-radius:0;padding:18px 12px}
    .site-layout-family-editorial.site-card-finish-default :is(#features,.role-work) .card{background:transparent}
    .site-layout-family-editorial :is(#features,.role-work) .card .badge{width:45px;height:45px;margin-bottom:13px;border-radius:7px;box-shadow:none}

    .site-layout-family-bento .hero:not(.hero-overlay){grid-template-columns:minmax(0,.77fr) minmax(0,1.23fr);align-items:stretch;gap:clamp(12px,2.55vw,35px)}
    .site-layout-family-bento .hero:not(.hero-overlay)>div:has(>h1){display:flex;flex-direction:column;justify-content:center;padding:clamp(19px,3.7vw,52px);background:var(--card);border:1px solid var(--line);border-radius:20px}
    .site-layout-family-bento .hero h1{font-size:clamp(2.2rem,4.55vw,4.3rem);line-height:1.01;letter-spacing:-.036em;text-transform:none}
    .site-layout-family-bento:not(.hero-frame-full) .hero:not(.hero-overlay) .hero-media{border-radius:20px;aspect-ratio:4/3;clip-path:none;align-self:stretch;box-shadow:none;width:100%;max-width:100%;min-height:0}
    .service-card-media{display:block;width:100%;aspect-ratio:17/8;max-height:180px;object-fit:cover;background-position:50% 50%;background-size:cover;border-radius:12px;margin-bottom:12px}
    @media(max-width:650px){.site-fluid #features:has(.service-card-media) .card{padding:14px}.service-card-media{aspect-ratio:2/1;max-height:142px;margin-bottom:9px}}
    .site-layout-family-bento :is(#features,.role-work) .grid{gap:12px;align-items:stretch}
    .site-layout-family-bento :is(#features,.role-work) .grid>.card{border-radius:18px;min-width:0}
    .site-layout-family-bento :is(#features,.role-work) .grid>.card:first-child{background-color:var(--card);border:1px solid var(--line)}
    .site-layout-family-bento :is(#features,.role-work) .grid>.card:first-child h3{font-size:clamp(1.35rem,2vw,1.95rem)}
    .site-layout-family-bento :is(#features,.role-work) .grid>.card:first-child p{max-width:44ch}

    .site-layout-family-neo .hero:not(.hero-overlay){grid-template-columns:minmax(0,.96fr) minmax(0,1.04fr);grid-template-areas:"visual intro";gap:clamp(22px,4vw,62px)}
    .site-layout-family-neo .hero h1{font-family:var(--b);font-weight:900;font-size:clamp(2.65rem,6.25vw,6.15rem);letter-spacing:-.052em;line-height:.98;text-transform:none}
    .site-layout-family-neo:not(.hero-frame-full) .hero:not(.hero-overlay) .hero-media{aspect-ratio:1.1;border-radius:0;clip-path:none;border:2px solid var(--ink);box-shadow:7px 7px 0 var(--ink)}
    .site-layout-family-neo:not(.hero-frame-full) .hero:not(.hero-overlay) .hero-media img{border-radius:0}
    .site-layout-family-neo .hero .actions .btn:not(.ghost){border:2px solid var(--ink);border-radius:4px;box-shadow:3px 3px 0 var(--ink)}
    .site-layout-family-neo :is(#features,.role-work) .grid{gap:15px}
    .site-layout-family-neo :is(#features,.role-work) .grid>.card{min-width:0;border:2px solid var(--ink);border-radius:0;box-shadow:4px 4px 0 var(--ink)}
    .site-layout-family-neo :is(#features,.role-work) .card .badge{box-shadow:none;border-radius:4px}
    @media(min-width:900px){
      .site-layout-family-editorial :is(#features,.role-work) .grid,.site-layout-family-neo :is(#features,.role-work) .grid{grid-template-columns:repeat(3,minmax(0,1fr))}
      .site-layout-family-bento :is(#features,.role-work) .grid:has(>.card:nth-child(3)){grid-template-columns:repeat(12,minmax(0,1fr))}
      .site-layout-family-bento :is(#features,.role-work) .grid:has(>.card:nth-child(3))>.card{grid-column:span 5}
      .site-layout-family-bento :is(#features,.role-work) .grid:has(>.card:nth-child(3))>.card:first-child{grid-column:span 7;grid-row:span 2;display:grid;align-content:center;padding:clamp(22px,3.35vw,48px)}
      .site-layout-family-bento :is(#features,.role-work) .grid:has(>.card:nth-child(3))>.card:nth-child(n+4){grid-column:span 4}
    }
    @media(max-width:780px){
      .site-layout.site-fluid .hero:not(.hero-overlay){grid-template-columns:minmax(0,1fr);grid-template-areas:"intro" "visual";gap:22px;align-items:stretch}
      .site-layout.site-fluid .hero.no-hero-media:not(.hero-overlay){grid-template-areas:"intro"}
      .site-layout .hero:not(.hero-overlay) .catalog-rail{grid-row:auto}
      .site-layout:not(.hero-frame-full) .hero:not(.hero-overlay) .hero-media{aspect-ratio:1.42}
      .site-layout.site-fluid :is(#features,.role-work) .grid{grid-template-columns:minmax(0,1fr)}
      .site-layout.site-fluid :is(#features,.role-work) .grid>.card{grid-column:auto;grid-row:auto}
      .site-layout-family-neo:not(.hero-frame-full) .hero:not(.hero-overlay) .hero-media{box-shadow:4px 4px 0 var(--ink);margin-inline-end:5px}
      .site-layout-family-neo :is(#features,.role-work) .grid>.card{margin-inline-end:4px}
    }
    .site-fluid .hero:not(.hero-overlay) .hero-media.portrait-grid{position:relative;display:grid;place-items:center;isolation:isolate;aspect-ratio:4/3;min-height:245px;border-radius:18px;overflow:hidden;background:radial-gradient(ellipse at 78% 16%,color-mix(in srgb,var(--a) 62%,white),transparent 66%),linear-gradient(145deg,var(--d),var(--p));clip-path:none}
    .portrait-grid::before{content:"";position:absolute;inset:8%;z-index:-1;border:1px solid #fff9;background:repeating-linear-gradient(90deg,transparent 0 calc(25% - 1px),#fff8 calc(25% - 1px) 25%),repeating-linear-gradient(0deg,transparent 0 calc(25% - 1px),#fff8 calc(25% - 1px) 25%);pointer-events:none}
    .site-fluid .hero .portrait-grid>img{display:block;width:min(58%,430px);height:82%;max-height:82%;object-fit:contain;object-position:50% 50%;filter:drop-shadow(0 8px 14px #0004);margin:0 0 6%}
    .portrait-grid-label{position:absolute;max-width:80%;left:50%;bottom:11%;transform:translateX(-50%);text-align:center;color:#fff;background:#191420;padding:.24em .5em .31em;overflow-wrap:anywhere;font-family:var(--h);line-height:1;font-size:clamp(1.5rem,5vw,3.2rem);letter-spacing:-.035em;box-shadow:0 4px 11px #0004}
    @media(max-width:580px){.site-fluid .hero:not(.hero-overlay) .hero-media.portrait-grid{aspect-ratio:1/1;min-height:0}}
    .shop-product-detail{display:grid;grid-template-columns:minmax(0,1.03fr) minmax(0,1fr);align-items:start;gap:clamp(18px,4vw,62px)}
    .shop-detail-media{border-radius:18px;overflow:hidden;background:var(--card);min-width:0}
    .shop-detail-media img{width:100%;height:auto;object-fit:contain;max-height:640px}
    .shop-detail-copy{min-width:0;overflow-wrap:anywhere}.shop-detail-copy dt{font-weight:700}.shop-detail-copy dd{margin:0 0 14px;color:var(--muted);white-space:pre-line}
    .site-footer-commerce{background:var(--card);color:var(--ink);padding:clamp(22px,4vw,36px) 0 16px;border-top:1px solid var(--line)}
    .site-footer-commerce .site-footer-main{display:grid;grid-template-columns:minmax(0,1.45fr) repeat(var(--footer-tail,1),minmax(0,1fr));gap:20px clamp(14px,3vw,40px)}
    .site-footer-commerce a,.site-footer-commerce p{color:var(--ink);opacity:1}
    .site-footer-commerce .site-footer-note,.site-footer-commerce .site-footer-legal{color:var(--muted)}
    .site-footer-commerce .site-footer-legal{border-color:var(--line);margin-top:19px;padding-top:12px}
    .site-footer-commerce .site-footer-nav{display:grid;grid-template-columns:minmax(0,1fr);gap:4px}
    .site-footer-commerce .site-footer-legal .site-footer-nav{display:flex;gap:4px 14px}
    .site-footer-commerce .site-footer-nav a,.site-footer-commerce .site-footer-contact a{display:inline-flex;align-items:center;min-height:36px;width:fit-content;max-width:100%;overflow-wrap:anywhere;word-break:break-word}
    .site-footer-commerce a[aria-current=page],.site-footer-commerce a:hover{text-decoration:underline;text-underline-offset:3px}
    .site-footer-commerce .site-footer-caption{color:var(--ink);font-weight:700;font-size:.8rem;letter-spacing:.045em}
    .site-footer-commerce .site-footer-note{white-space:pre-line}
    .commerce-contact .shop-links{margin:0}.commerce-contact .site-footer-note{white-space:pre-line}
    @media(max-width:850px){.site-footer-commerce .site-footer-main{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 12px}.site-footer-commerce .site-footer-main>div:first-child{grid-column:1/-1}.site-footer-commerce .site-footer-links,.site-footer-commerce .site-footer-contact{gap:3px}.site-footer-commerce .site-footer-legal{gap:3px 10px}}
    .shop-links{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0 0}.shop-links .btn{white-space:normal}
    .shop-policies{display:flex;flex-wrap:wrap;gap:10px 18px;margin:18px 0}.shop-policy p{white-space:pre-line;overflow-wrap:anywhere}
    .shop-nav-note{margin-top:11px}.site-shop-restaurant #shop .product:first-child .pimg{aspect-ratio:2/1}
    .site-shop-textile #shop .pimg{aspect-ratio:4/3}.site-shop-furniture #shop .product:first-child .pimg{aspect-ratio:8/5}
    .site-shop-digital #shop .pimg{aspect-ratio:5/3}.site-shop-skincare #shop .pimg{aspect-ratio:4/3}
    .site-shop-restaurant #features .grid{gap:10px}.site-shop-restaurant #features .card{border-radius:12px}
    @media(max-width:680px){.shop-product-detail{grid-template-columns:minmax(0,1fr)}}
    .site-fluid .site-footer-b2b-compact{padding:22px 0 15px;border-top:1px solid var(--line)}
    .site-footer-b2b-compact .site-footer-main{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr) minmax(0,.85fr);gap:12px 18px}
    .site-footer-b2b-compact .site-footer-legal{margin-top:14px}.site-footer-b2b-compact .site-footer-nav{gap:5px 11px}
    .site-fluid .site-footer.site-footer-b2b-contrast{background:#15202b;color:#f8fbfc;border-top:3px solid #415666}
    .site-fluid .site-footer-b2b-contrast :is(a,b,strong,span,p){color:#f8fbfc;opacity:1}
    .site-footer-b2b-contrast .site-footer-legal{border-top-color:#647686}
    @media(max-width:660px){.site-footer-b2b-compact .site-footer-main{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:11px}.site-footer-b2b-compact .site-footer-main>div:first-child{grid-column:1/-1}}

    .site-fluid .hero.editorial-poster.hero-poster-grid{display:grid;grid-template-columns:minmax(0,.68fr) minmax(0,1.32fr);grid-template-areas:"lead lead" "detail art";gap:clamp(14px,3vw,42px);align-items:end;text-align:start}
    .site-fluid .hero.editorial-poster.hero-poster-grid>.poster-lead{grid-area:lead;text-align:start;padding-block-end:clamp(13px,2vw,23px);border-block-end:1px solid var(--line);min-width:0;max-width:none;margin:0}
    .site-fluid .hero.editorial-poster.hero-poster-grid>.poster-details{grid-area:detail;align-self:end;min-width:0}
    .site-fluid .hero.editorial-poster.hero-poster-grid>.hero-media{grid-area:art;aspect-ratio:1.83;border-radius:8px;clip-path:none;min-height:0;box-shadow:none}
    .site-fluid .hero.editorial-poster.hero-poster-grid>.hero-media>.art{min-height:0}
    .site-fluid .hero.editorial-poster.hero-poster-grid h1{font-family:Impact,'Arial Narrow',var(--b),sans-serif;font-size:clamp(2.65rem,7.1vw,7rem);font-weight:900;line-height:.91;letter-spacing:-.045em;text-transform:uppercase;max-width:15ch;overflow-wrap:anywhere}
    .site-fluid .hero.editorial-poster.hero-poster-grid .poster-details p{margin-inline:0;max-width:43ch}
    .site-fluid .hero.editorial-poster.hero-poster-grid .poster-details .actions{justify-content:flex-start;margin-top:16px}
    .site-fluid .hero.editorial-poster.hero-poster-grid.no-hero-media{grid-template-columns:minmax(0,1fr);grid-template-areas:"lead" "detail"}
    @media(max-width:780px){.site-fluid .hero.editorial-poster.hero-poster-grid{grid-template-columns:minmax(0,1fr);grid-template-areas:"lead" "art" "detail";gap:17px}.site-fluid .hero.editorial-poster.hero-poster-grid.no-hero-media{grid-template-areas:"lead" "detail"}.site-fluid .hero.editorial-poster.hero-poster-grid h1{font-size:clamp(2.6rem,9vw,4.8rem)}}
    .site-b2b-refined .hero:not(.editorial-poster) .hero-media{min-width:0;max-width:100%;box-shadow:none;border-radius:15px}
    .site-b2b-refined .hero:not(.editorial-poster) h1{letter-spacing:-.045em;font-weight:700}
    .site-b2b-refined .hero:not(.editorial-poster) .actions{gap:7px;align-items:center}
    .site-b2b-refined .hero:not(.editorial-poster) .actions .btn{padding:10px 15px;font-size:.86rem}
    .site-b2b-refined .b2b-path-list li>a{min-height:44px;border-radius:9px;gap:9px}
    .site-b2b-refined #features .card{min-width:0;box-shadow:none}
    .site-b2b-refined #features .card p{line-height:1.48}
    .site-b2b-refined #features .service-card-media{border-radius:10px;max-height:155px}
    .site-b2b-refined.site-starter-corporate-services:not(.site-layout-family-bento):not(.site-layout-family-neo) #features .grid{gap:0 22px}
    .site-b2b-refined.site-starter-corporate-services:not(.site-layout-family-bento):not(.site-layout-family-neo) #features .card{border:0;border-top:1px solid var(--line);border-radius:0;background:transparent;padding:12px 2px}
    .site-b2b-refined.site-starter-corporate-services .hero:not(.editorial-poster):not(.hero-overlay) .hero-media{aspect-ratio:5/4}
    .site-b2b-refined.site-starter-creative-agency .hero:not(.editorial-poster) h1{font-family:var(--b);font-weight:800;max-width:13ch}
    .site-b2b-refined.site-starter-creative-agency.site-layout-family-bento #features .grid>.card:nth-child(2){background:var(--s)}
    .site-b2b-refined.site-starter-creative-agency .b2b-links{background:var(--ink);color:var(--bg)}
    .site-b2b-refined.site-starter-creative-agency .b2b-links p{color:var(--bg)}
    .site-b2b-refined.site-starter-creative-agency .b2b-path-list li>a{background:var(--bg);color:var(--ink)}
    .site-b2b-refined.site-starter-property-advisory .hero.hero-editorial .hero-media{aspect-ratio:2.1}
    .site-b2b-refined.site-starter-property-advisory #features .card{border-radius:9px}
    .site-b2b-refined.site-starter-builders-development .b2b-links{border-block:1px solid var(--line)}
    .site-b2b-refined.site-starter-builders-development #features .grid>.card{border-radius:6px}
    .site-b2b-refined.site-starter-consultation-landing .hero:not(.editorial-poster):not(.hero-overlay) .hero-media{aspect-ratio:1.65}
    .site-b2b-refined.site-starter-consultation-landing #features .card{border-radius:10px;padding:14px}
    @media(min-width:781px){
      .site-fluid.site-b2b-hero-image-left .hero.hero-split:not(.hero-overlay):not(.no-hero-media){grid-template-areas:"visual copy";grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr)}
      .site-fluid.site-b2b-hero-text-left .hero.hero-split:not(.hero-overlay):not(.no-hero-media){grid-template-areas:"copy visual";grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr)}
      .site-fluid:is(.site-b2b-hero-image-left,.site-b2b-hero-text-left) .hero.hero-split:not(.hero-overlay):not(.no-hero-media)>:first-child{grid-area:copy}
      .site-fluid:is(.site-b2b-hero-image-left,.site-b2b-hero-text-left) .hero.hero-split:not(.hero-overlay):not(.no-hero-media)>.hero-media{grid-area:visual}
      .site-fluid.site-b2b-refined .site-nav>.wrap{display:grid;grid-template-columns:minmax(9.5rem,1fr) minmax(0,2.6fr) auto;align-items:center;gap:8px clamp(8px,1.6vw,22px)}
      .site-fluid.site-b2b-refined .site-nav .brand{grid-area:1/1;order:0}
      .site-fluid.site-b2b-refined .site-nav ul.site-menu{grid-area:1/2;order:0;justify-content:flex-end;border:0;padding:0}
      .site-fluid.site-b2b-refined .site-nav>.wrap>.btn{grid-area:1/3;order:0}
    }
    @media(max-width:780px){
      .site-fluid.site-b2b-refined .site-nav-hamburger>.wrap{position:relative;grid-template-columns:minmax(0,1fr) auto auto;gap:4px 7px}
      .site-fluid.site-b2b-refined .site-nav-hamburger.site-nav-single-cta>.wrap{grid-template-columns:minmax(0,1fr) auto}
      .site-fluid.site-b2b-refined .site-nav-hamburger .site-drawer{grid-area:1/2;position:static;border-top:0}
      .site-fluid.site-b2b-refined .site-nav-hamburger .site-drawer summary{margin:0}
      .site-fluid.site-b2b-refined .site-nav-hamburger>.wrap>.btn{grid-area:1/3}
      .site-fluid.site-b2b-refined .site-nav-hamburger .site-drawer[open]>ul{position:absolute;top:100%;left:0;right:0;background:var(--header-bg,var(--bg));border:1px solid var(--line);padding:9px 12px;box-shadow:0 10px 24px #18233124;z-index:12}
      .site-b2b-refined .hero:not(.editorial-poster):not(.hero-overlay){gap:16px}
      .site-b2b-refined .hero:not(.editorial-poster) h1{font-size:clamp(1.9rem,9vw,2.7rem);line-height:1.02}
      .site-b2b-refined .hero:not(.hero-overlay):not(.editorial-poster) .hero-media,.site-b2b-refined.site-starter-property-advisory .hero.hero-editorial .hero-media{aspect-ratio:4/3}
      .site-b2b-refined #features .card{padding:13px}
      .site-b2b-refined #features .service-card-media{max-height:132px}
    }
.site-fluid:is(.site-b2b-refined,.site-b2b-composition) #features>.wrap>.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;overflow:visible;margin-top:18px;padding:0;align-items:stretch}
.site-fluid:is(.site-b2b-refined,.site-b2b-composition) #features .grid>.card{grid-column:auto;grid-row:auto;min-width:0;display:flex;flex-direction:column;align-content:start;padding:clamp(12px,1.45vw,18px);border-radius:12px;text-align:left}
.site-fluid:is(.site-b2b-refined,.site-b2b-composition) #features .grid>.card h3{font-size:clamp(1.03rem,1.45vw,1.27rem);line-height:1.2;margin:6px 0}
.site-fluid:is(.site-b2b-refined,.site-b2b-composition) #features .grid>.card p{font-size:.91rem;margin:0}
.site-fluid:is(.site-b2b-refined,.site-b2b-composition) #features .service-card-media{height:clamp(85px,11vw,132px);aspect-ratio:auto;margin:0 0 8px;border-radius:8px}
.site-fluid:is(.site-b2b-refined,.site-b2b-composition) #features .card:has(.service-card-media)>.badge{display:none}
.site-fluid:is(.site-b2b-refined,.site-b2b-composition).sd-b2b-shape-square #features .grid>.card{border-radius:2px}
.site-fluid:is(.site-b2b-refined,.site-b2b-composition).sd-b2b-shape-soft #features .grid>.card{border-radius:22px}
.site-fluid:is(.site-b2b-refined,.site-b2b-composition).sd-b2b-shape-cut #features .grid>.card{border-radius:20px 2px 20px 2px}
.site-fluid .sd-b2b-hero{box-sizing:border-box;display:grid;align-items:center;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(18px,4vw,54px);padding:clamp(24px,5vw,65px) 0}
.site-fluid .sd-b2b-hero .hero-media{min-height:0;grid-area:auto;aspect-ratio:3/2}
.site-fluid .sd-b2b-hero .sd-b2b-copy{position:relative;min-width:0;grid-area:auto;z-index:1}
.site-fluid .sd-b2b-hero h1{font-size:clamp(2.6rem,6.1vw,6.25rem);line-height:.99;max-width:13ch;overflow-wrap:anywhere}
.site-fluid .sd-b2b-hero p{max-width:51ch}
.site-fluid .sd-b2b-hero .actions{gap:8px;flex-wrap:wrap}
.site-fluid.sd-b2b-magazine .sd-b2b-hero{grid-template-columns:minmax(0,1fr) minmax(0,1.55fr);align-items:end;border-bottom:1px solid var(--line)}
.site-fluid.sd-b2b-magazine .sd-b2b-hero h1{font-family:Georgia,serif;font-weight:500;letter-spacing:-.055em}
.site-fluid.sd-b2b-magazine .sd-b2b-hero .hero-media{border-radius:32px 4px 32px 4px}
.site-fluid.sd-b2b-magazine .site-nav{border-bottom:2px solid var(--p)}
.site-fluid.sd-b2b-corporate .sd-b2b-hero{grid-template-columns:minmax(0,1.05fr) minmax(0,1fr)}
.site-fluid.sd-b2b-corporate .sd-b2b-hero h1{font-family:var(--b);font-size:clamp(2.5rem,5vw,5rem);font-weight:750}
.site-fluid.sd-b2b-corporate .site-nav .brand{letter-spacing:-.035em}
.site-fluid.sd-b2b-cinematic .sd-b2b-hero{isolation:isolate;position:relative;display:flex;min-height:clamp(380px,44vw,590px);margin-block:clamp(15px,3vw,35px);padding:clamp(24px,5.5vw,76px);overflow:hidden;border-radius:16px;background:#101c24;color:#fff}
.site-fluid.sd-b2b-cinematic .sd-b2b-hero .hero-media{position:absolute;inset:0;width:100%;height:100%;max-width:none;border-radius:0;z-index:-2}
.site-fluid.sd-b2b-cinematic .sd-b2b-hero::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,#071119f7 0%,#0a1520d9 35%,#0b172366 64%,transparent 95%);pointer-events:none}
.site-fluid.sd-b2b-cinematic .sd-b2b-hero :is(.eyebrow,h1,p){color:#fff}
.site-fluid.sd-b2b-cinematic .sd-b2b-hero .btn.ghost{border-color:#fff9;color:#fff;background:#101c2499}
.site-fluid.sd-b2b-cinematic .site-nav{border-bottom:3px solid var(--p)}
.site-fluid .sd-b2b-hero.no-hero-media{display:block;min-height:0}
.site-fluid .sd-b2b-page-art{display:block;width:100%;max-height:350px;object-fit:cover;border-radius:14px;margin:0 0 18px}
@media(min-width:781px){
.site-fluid.sd-b2b-magazine:not(.site-b2b-hero-text-left) .sd-b2b-hero{grid-template-columns:minmax(0,1.55fr) minmax(0,1fr)}
.site-fluid.sd-b2b-magazine:not(.site-b2b-hero-text-left) .sd-b2b-hero>.hero-media{grid-column:1;grid-row:1}
.site-fluid.sd-b2b-magazine:not(.site-b2b-hero-text-left) .sd-b2b-copy{grid-column:2;grid-row:1}
.site-fluid:is(.sd-b2b-magazine,.sd-b2b-corporate).site-b2b-hero-image-left .sd-b2b-hero>.hero-media{grid-column:1;grid-row:1}
.site-fluid:is(.sd-b2b-magazine,.sd-b2b-corporate).site-b2b-hero-image-left .sd-b2b-copy{grid-column:2;grid-row:1}
}
@media(max-width:780px){
.site-fluid:is(.sd-b2b-magazine,.sd-b2b-corporate) .sd-b2b-hero{grid-template-columns:minmax(0,1fr)}
.site-fluid:is(.site-b2b-refined,.site-b2b-composition) #features>.wrap>.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.site-fluid.sd-b2b-cinematic .sd-b2b-hero{min-height:360px}
.site-fluid.sd-b2b-cinematic .sd-b2b-hero::after{background:linear-gradient(90deg,#071119ef,#0a1520aa 64%,#0b17236b)}
.site-fluid .sd-b2b-hero h1{font-size:clamp(2.1rem,8vw,3.6rem)}
}
@media(max-width:319px){.site-fluid:is(.site-b2b-refined,.site-b2b-composition) #features>.wrap>.grid{grid-template-columns:minmax(0,1fr)}}
.site-fluid.sd-digital{--dp-ink:#1d2030;--dp-muted:#4c5365;--dp-panel:#f8f8fc;--dp-rule:#cfd5e0}
.site-fluid.sd-digital .sd-digital-hero{display:grid;position:relative;isolation:isolate;grid-template-columns:minmax(0,.95fr) minmax(0,1.05fr);align-items:center;gap:clamp(16px,4vw,55px);margin-block:clamp(18px,4vw,56px);padding:clamp(20px,5vw,65px);min-height:0;border-radius:clamp(18px,4vw,45px);color:var(--dp-ink);background:var(--dp-panel);border:1px solid var(--dp-rule)}
.site-fluid.sd-digital .sd-digital-copy{min-width:0;grid-area:auto}
.site-fluid.sd-digital .sd-digital-copy h1{font-family:system-ui,sans-serif;font-size:clamp(2.15rem,5.7vw,5.4rem);line-height:.97;letter-spacing:-.075em;max-width:12ch;font-weight:730;color:var(--dp-ink);text-transform:none}
.site-fluid.sd-digital .sd-digital-copy :is(.eyebrow,p){color:var(--dp-muted)}
.site-fluid.sd-digital .sd-digital-copy .actions{gap:8px;flex-wrap:wrap}
.site-fluid.sd-digital .sd-digital-copy .btn{min-height:42px;padding:9px 15px}
.site-fluid.sd-digital .sd-digital-copy .btn.ghost{color:var(--dp-ink);border-color:var(--dp-rule)}
.site-fluid.sd-digital .sd-digital-stage{grid-area:auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;min-width:0}
.site-fluid.sd-digital .sd-digital-stage .hero-media{width:100%;min-height:0;aspect-ratio:4/3;border-radius:18px}
.site-fluid.sd-digital .sd-digital-custom-photo{display:block}
.site-fluid.sd-digital .sd-digital-tile{color:#212338;min-width:0;padding:clamp(8px,1.65vw,17px);min-height:clamp(90px,13vw,160px);border-radius:clamp(12px,2.5vw,24px);border:1px solid #fff8;text-decoration:none;display:flex;flex-direction:column;justify-content:space-between;gap:10px;box-shadow:inset 0 1px 1px #fffc,0 8px 22px #353c6824;background:linear-gradient(147deg,#c4e4fa,#d4c0f6 56%,#ffdac8);overflow:hidden}
.site-fluid.sd-digital .sd-digital-tile:is(:hover,:focus-visible){outline:2px solid #32416e;outline-offset:2px}
.site-fluid.sd-digital .sd-tile-1{background:linear-gradient(148deg,#b7f1e7,#bedbf0 51%,#bcb7e9)}
.site-fluid.sd-digital .sd-tile-2{background:linear-gradient(143deg,#f9eadb,#e5d8f0,#cbdcf7)}
.site-fluid.sd-digital .sd-tile-3{background:linear-gradient(150deg,#f6dfd6,#efd3f5,#b8d0ee)}
.site-fluid.sd-digital .sd-tile-label{display:block;font-weight:650;font-size:.83rem;overflow-wrap:anywhere}
.site-fluid.sd-digital .sd-tile-charm,.site-fluid.sd-digital .sd-digital-placeholder{display:block;margin:4px auto;width:clamp(24px,6vw,66px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 26% 21%,#fff,#c7e3ff 29%,#798cff 58%,#6068c7);box-shadow:inset 2px 2px 7px #fff8,0 7px 14px #4652a457}
.site-fluid.sd-digital .sd-tile-1 .sd-tile-charm{border-radius:23%;transform:rotate(-15deg);background:radial-gradient(circle at 26% 21%,#fff,#c6fff1 30%,#56c1cb 60%,#4c70c1)}
.site-fluid.sd-digital .sd-tile-2 .sd-tile-charm{border-radius:40% 60% 55% 45%;background:radial-gradient(circle at 26% 21%,#fff,#ffe2ce 32%,#e799b4 68%,#a87adb)}
.site-fluid.sd-digital .sd-tile-3 .sd-tile-charm{border-radius:45% 35%;background:radial-gradient(circle at 26% 21%,#fff,#e1d4ff 35%,#9290da 64%,#7476bc)}
.site-fluid.sd-digital-pearl .sd-digital-hero{--dp-panel:#f8f7f1;--dp-rule:#d9d9d1;box-shadow:inset 0 2px 4px #fff,0 18px 50px #3b40511f}
.site-fluid.sd-digital-pearl .sd-digital-stage{padding:9px;border-radius:26px;background:linear-gradient(145deg,#ffffffa3,#f8f4fa70);border:1px solid #fff;box-shadow:inset 0 2px 5px #fff8}
.site-fluid.sd-digital-pearl .sd-digital-tile:first-child:nth-last-child(3){grid-row:span 2;justify-content:end;background:radial-gradient(ellipse at 17% 16%,#86deec,transparent 53%),linear-gradient(155deg,#8ebaf8,#c4a0ed 58%,#f0c5d0)}
.site-fluid.sd-digital-vision .sd-digital-hero{--dp-panel:#f5f7fc;--dp-rule:#d4dded}
.site-fluid.sd-digital-vision .sd-digital-stage .sd-digital-tile{border-radius:14px;box-shadow:0 5px 14px #605da52b}
.site-fluid.sd-digital-citrus .sd-digital-hero{--dp-panel:#fff4e8;--dp-rule:#f1d9c2;border-radius:12px;margin-bottom:14px;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr)}
.site-fluid.sd-digital-citrus .sd-digital-copy h1{font-family:Georgia,serif;font-weight:500;letter-spacing:-.055em}
.site-fluid.sd-digital-citrus .sd-citrus-sculpture{display:block;position:relative;aspect-ratio:4/3;border-radius:8px;background:linear-gradient(144deg,#fff3e3,#f3be94);overflow:hidden}
.sd-citrus-sculpture span{position:absolute;display:block;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 32% 21%,#ffdfad,#ff9d39 36%,#e75f17 65%,#972c0d);box-shadow:12px 19px 24px #82401346;left:48%;top:17%;width:37%}
.sd-citrus-sculpture span:nth-child(2){width:23%;left:31%;top:53%}
.sd-citrus-sculpture span:nth-child(3){border-radius:60% 0;transform:rotate(-15deg);width:16%;left:60%;top:12%;background:linear-gradient(150deg,#d8db95,#737c35 63%,#314b23)}
.sd-digital-band{background:#ad4319;color:#fff;padding:13px 0}
.sd-digital-band .wrap{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.sd-digital-band a{font-weight:650;color:#fff}
.site-fluid.sd-digital #shop .product{min-width:0;border-radius:14px}
.site-fluid.sd-digital #shop .product .pimg{aspect-ratio:16/10}
.site-fluid.sd-digital #shop .product .pbody{padding:14px}
.site-fluid.sd-digital .sd-digital-hero.sd-digital-text-only{display:block}
@media(max-width:730px){
.site-fluid.sd-digital .sd-digital-hero{grid-template-columns:minmax(0,1fr);gap:16px}
.site-fluid.sd-digital .sd-digital-copy h1{font-size:clamp(2rem,9vw,3.5rem)}
.site-fluid.sd-digital .sd-digital-stage{gap:8px}
.site-fluid.sd-digital #shop .products:not(.site-display-slides){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));overflow:visible;gap:9px}
.site-fluid.sd-digital #shop .products:not(.site-display-slides) .product{grid-column:auto}
.site-fluid.sd-digital #shop .product .pbody{padding:10px}
.site-fluid.sd-digital #shop .product .shop-links .btn{font-size:.79rem;padding:7px 8px}
.site-fluid.sd-digital #shop .product h3{font-size:.99rem;overflow-wrap:anywhere}
.site-fluid.sd-digital #shop .product p{font-size:.85rem}
}
@media(max-width:325px){.site-fluid.sd-digital #shop .products:not(.site-display-slides){grid-template-columns:minmax(0,1fr)}}
.site-fluid.sd-niche-typography :is(.hero,.page-hero) h1{font-family:var(--h);text-transform:none;letter-spacing:-.056em;line-height:1.02}
.site-fluid.sd-niche-typography :is(nav,.btn,#shop .product,.site-footer){font-family:var(--b)}
.site-fluid.sd-niche-typography #shop :is(.pprice,.old){font-variant-numeric:tabular-nums}
.site-fluid.sd-niche-shop #shop .product{min-width:0}
.site-fluid.sd-niche-shop #shop .product .shop-links>.btn{max-width:100%;white-space:normal}
.site-fluid.sd-niche-shop #shop .product .pimg{max-height:245px}
.site-fluid.sd-shop-furniture #shop .product .pimg{max-height:290px}
.site-fluid.sd-shop-restaurant #shop .product .pimg{aspect-ratio:5/4}
.site-fluid.sd-shop-skincare #shop .product .pimg{aspect-ratio:1}
.site-fluid.sd-shop-textile #shop .product .pimg{aspect-ratio:4/3}
.site-fluid.sd-digital-pearl .sd-digital-stage:has(>.sd-digital-tile:nth-child(2):last-child){grid-template-columns:minmax(0,1.18fr) minmax(0,.82fr);align-items:end}
.site-fluid.sd-digital-pearl .sd-digital-stage>.sd-digital-tile:first-child:nth-last-child(2){min-height:clamp(118px,20vw,250px);background:radial-gradient(ellipse at 17% 16%,#86deec,transparent 53%),linear-gradient(155deg,#8ebaf8,#c4a0ed 58%,#f0c5d0)}
.site-fluid:is(.sd-depth-glass,.sd-depth-clay,.sd-depth-studio) .hero:not(.hero-overlay){position:relative;isolation:isolate}
.site-fluid .sd-hero-depth{position:absolute;pointer-events:none;z-index:1;inset:auto 2% 8% auto;display:flex;align-items:end;gap:4px;opacity:.73}
.site-fluid .sd-hero-depth i{display:block;width:clamp(20px,5vw,66px);aspect-ratio:1;border-radius:40%;transform:rotate(14deg);background:radial-gradient(circle at 27% 18%,#fff 1%,color-mix(in srgb,var(--s) 85%,white) 28%,var(--a) 79%);box-shadow:inset 1px 2px 6px #fffb,3px 6px 12px #14152930}
.site-fluid .sd-hero-depth i+i{width:clamp(10px,2.5vw,30px);transform:rotate(-10deg)}
.site-fluid.sd-depth-glass .sd-hero-depth i{border-radius:50%;border:1px solid #fff9;background:radial-gradient(circle,transparent 37%,#fff8 43%,color-mix(in srgb,var(--a) 63%,transparent) 57%,#fff4 67%);backdrop-filter:blur(4px)}
.site-fluid.sd-depth-clay .sd-hero-depth i{border-radius:36% 52% 34% 48%;background:radial-gradient(circle at 22% 18%,#fff9,var(--s) 31%,var(--a) 84%)}
.site-fluid.sd-depth-studio .sd-hero-depth i{transform:rotate(14deg);border-radius:14% 38% 27% 35%}
.site-fluid .hero.no-hero-media .sd-hero-depth,.site-fluid .hero.sd-digital-text-only .sd-hero-depth{display:none}
@media(min-width:326px) and (max-width:730px){
.site-fluid.sd-niche-shop #shop .products:not(.site-display-slides){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));overflow:visible;gap:9px;margin-top:15px}
.site-fluid.sd-niche-shop #shop .products:not(.site-display-slides)>.product{grid-column:auto;grid-row:auto}
.site-fluid.sd-niche-shop #shop .product .pimg{height:auto;aspect-ratio:4/3}
.site-fluid.sd-niche-shop #shop .product .pbody{padding:10px}
.site-fluid.sd-niche-shop #shop .product .shop-links{display:flex;flex-wrap:wrap;gap:5px}
.site-fluid.sd-niche-shop #shop .product .shop-links .btn{font-size:.8rem;padding:7px 8px}
.site-fluid.sd-niche-shop #shop .product h3{font-size:1rem;line-height:1.19;overflow-wrap:anywhere}
.site-fluid.sd-niche-shop #shop .product p{font-size:.86rem;overflow-wrap:anywhere}
.site-fluid.sd-niche-portfolio :is(.work-gallery,.role-work) .grid:has(>.card:nth-child(2)){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;overflow:visible}
.site-fluid.sd-niche-portfolio :is(.work-gallery,.role-work) .grid>.card{grid-column:auto;grid-row:auto;min-width:0;padding:10px;overflow-wrap:anywhere}
.site-fluid.sd-niche-typography :is(.hero,.page-hero) h1{font-size:clamp(2rem,8.5vw,2.65rem)}
.site-fluid.sd-niche-typography .hero p{font-size:1rem;line-height:1.57}
}
.site-fluid .site-footer-main>div{min-width:0}
.site-fluid .site-footer :is(a,p,span,strong){overflow-wrap:anywhere}
.site-fluid .site-footer :is(a,button):focus-visible{outline:2px solid currentColor;outline-offset:3px}
.site-fluid #shop :is(.site-display-pricing,.site-display-pricing-feature){display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;align-items:stretch;margin-top:18px}
.site-fluid #shop :is(.site-display-pricing,.site-display-pricing-feature)>.sd-price-card{min-width:0;display:flex;flex-direction:column;grid-row:auto;grid-column:auto;overflow:hidden;border:1px solid var(--line)}
.site-fluid #shop .sd-price-card .pimg{aspect-ratio:3/1;max-height:134px}
.site-fluid #shop .sd-price-card .pbody{flex:1;display:flex;flex-direction:column;gap:6px;padding:clamp(11px,2vw,22px)}
.site-fluid #shop .sd-price-card h3{font-size:clamp(1rem,2vw,1.52rem);margin:0;overflow-wrap:anywhere}
.site-fluid #shop .sd-price-card .pprice{font:750 clamp(1.03rem,2.25vw,1.76rem)/1.15 var(--b);font-variant-numeric:tabular-nums}
.site-fluid #shop .sd-price-card :is(.pprice,.old){white-space:normal;overflow-wrap:anywhere}
.site-fluid #shop .sd-price-card .pbody p{font-size:.89rem;line-height:1.48;margin:0}
.site-fluid #shop .sd-price-card .shop-links{margin:auto 0 0;padding-top:7px}
.site-fluid #shop .sd-price-features{margin:0;padding:0 0 0 1.1em;color:var(--muted);font-size:.82rem;overflow-wrap:anywhere}
.site-fluid #shop .site-display-pricing-feature>.sd-price-card:first-child{border-color:var(--accent-ink);box-shadow:inset 0 3px 0 var(--accent-ink)}
@media(min-width:1050px){.site-fluid #shop .site-display-pricing-feature{grid-template-columns:minmax(0,1.25fr) repeat(2,minmax(0,1fr))}}
@media(max-width:730px){.site-fluid #shop :is(.site-display-pricing,.site-display-pricing-feature){grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.site-fluid #shop .sd-price-card .pimg{aspect-ratio:16/9}}
@media(max-width:325px){.site-fluid #shop :is(.site-display-pricing,.site-display-pricing-feature){grid-template-columns:minmax(0,1fr)}}

.sd-demo-price{display:flex;flex-wrap:wrap;align-items:baseline;gap:3px 7px}
.sd-demo-price small{color:var(--muted);font-size:.73rem}
.sd-service-price{padding-block:6px 22px}
.sd-service-price .card{padding:16px 20px}
.sd-service-price h2{font-size:1.45rem;margin:0 0 8px}
.site-fluid.sd-price-palette-pearl{--sd-price-a:#efeffd;--sd-price-b:#d8f2e9;--sd-price-c:#e9ddfb}
.site-fluid.sd-price-palette-lagoon{--sd-price-a:#e9f2ff;--sd-price-b:#c7ebf7;--sd-price-c:#cbe6fe}
.site-fluid.sd-price-palette-sunset{--sd-price-a:#fff1ec;--sd-price-b:#ffdbbf;--sd-price-c:#ffe6e9}
.site-fluid:is(.sd-price-palette-pearl,.sd-price-palette-lagoon,.sd-price-palette-sunset) #shop .sd-price-card .pbody{background:linear-gradient(151deg,var(--sd-price-a),var(--sd-price-b));color:#20253a}
.site-fluid:is(.sd-price-palette-pearl,.sd-price-palette-lagoon,.sd-price-palette-sunset) #shop .sd-price-card:nth-child(2n) .pbody{background:linear-gradient(151deg,var(--sd-price-c),var(--sd-price-a))}
.site-fluid:is(.sd-price-palette-pearl,.sd-price-palette-lagoon,.sd-price-palette-sunset) #shop .sd-price-card .pbody :is(h3,p,.pprice,.old,.sd-demo-price small,.sd-price-features){color:#20253a}
@media(min-width:781px){
.site-fluid .site-nav.sd-nav-inline>.wrap,.site-fluid .site-nav.sd-nav-drawer>.wrap{display:grid;grid-template-columns:minmax(8rem,1fr) minmax(0,2.4fr) auto;min-height:62px;gap:8px clamp(8px,1.5vw,16px);position:relative}
.site-fluid .site-nav:is(.sd-nav-inline,.sd-nav-drawer) .brand{grid-area:1/1}
.site-fluid .site-nav:is(.sd-nav-inline,.sd-nav-drawer)>.wrap>.btn{grid-area:1/3;margin:0}
.site-fluid .site-nav.sd-nav-inline ul.site-menu{display:flex;grid-area:1/2;justify-content:flex-end;margin:0}
.site-fluid .site-nav.sd-nav-masthead>.wrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr) minmax(0,1fr);gap:3px 10px;text-align:center;position:relative}
.site-fluid .site-nav.sd-nav-masthead .brand{grid-area:1/2;justify-content:center;min-height:42px;margin:0}
.site-fluid .site-nav.sd-nav-masthead ul.site-menu{display:flex;grid-area:2/1/2/4;justify-content:center;margin:0;padding:6px 0;border-top:1px solid var(--line)}
.site-fluid .site-nav.sd-nav-masthead>.wrap>.btn{grid-area:1/3;justify-self:end;margin:0}
.site-fluid .site-nav.sd-nav-drawer ul.site-menu{display:none}
.site-fluid .site-nav.sd-nav-drawer .site-drawer{display:block;grid-area:1/2;justify-self:end;margin:0;border:0;padding:0;background:transparent}
.site-fluid .site-nav.sd-nav-drawer .site-drawer summary{cursor:pointer;min-height:44px;display:flex;align-items:center;gap:7px;padding:6px 10px}
.site-fluid .site-nav.sd-nav-drawer .site-drawer[open]>ul{display:grid;position:absolute;top:100%;right:0;grid-template-columns:repeat(2,minmax(0,1fr));width:min(380px,95vw);border:1px solid var(--line);padding:10px 14px;margin:0;background:var(--header-bg,var(--bg));box-shadow:0 10px 28px #19223224;border-radius:10px}
.site-fluid .site-nav.sd-nav-drawer .site-drawer[open]>ul a{display:flex;align-items:center;min-height:36px}
}
.site-fluid .hero.sd-arranged-hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-areas:none;align-items:center;gap:clamp(16px,4vw,55px);padding:clamp(24px,6vw,76px) 0;text-align:left}
.site-fluid .hero.sd-arranged-hero .sd-arranged-copy{min-width:0;grid-area:auto}
.site-fluid .hero.sd-arranged-hero .sd-arranged-copy h1{line-height:1.02;letter-spacing:-.053em;text-wrap:balance;overflow-wrap:anywhere}
.site-fluid .hero.sd-arranged-hero .sd-arranged-copy p{margin-inline:0;text-align:left;max-width:52ch}
.site-fluid .hero.sd-arranged-hero .actions{justify-content:flex-start;gap:8px;flex-wrap:wrap}
.site-fluid .hero.sd-arranged-hero>:is(.hero-media,.sd-digital-stage){grid-area:auto;min-width:0}
.site-fluid .hero.sd-arranged-hero>.hero-media{aspect-ratio:3/2;min-height:0}
.site-fluid .hero.sd-arranged-hero.sd-hero-spotlight{grid-template-columns:minmax(0,1fr);text-align:center;gap:18px;padding-block:clamp(20px,5vw,55px)}
.site-fluid .sd-hero-spotlight .sd-arranged-copy h1{max-width:18ch;margin-inline:auto}
.site-fluid .sd-hero-spotlight .sd-arranged-copy p{margin-inline:auto;text-align:center}
.site-fluid .sd-hero-spotlight .actions{justify-content:center}
.site-fluid .sd-hero-spotlight>:is(.hero-media,.sd-digital-stage){width:min(100%,57rem);margin-inline:auto}
.site-fluid .sd-hero-spotlight>.hero-media{aspect-ratio:2/1;background:var(--s)}
.site-fluid .sd-hero-spotlight .hero-media>img{object-fit:contain}
.site-fluid .sd-hero-spotlight .hero-media>.cover-sample{background-size:contain;background-repeat:no-repeat;background-position:center}
.site-fluid .hero.sd-arranged-hero.no-hero-media{grid-template-columns:minmax(0,1fr);max-width:780px}
.site-fluid .hero.sd-arranged-hero.sd-hero-type{text-align:center}
.site-fluid .hero.sd-arranged-hero.sd-hero-type .sd-arranged-copy p{margin-inline:auto;text-align:center}
.site-fluid .hero.sd-arranged-hero.sd-hero-type .actions{justify-content:center}
@media(min-width:781px){
.site-fluid .hero.sd-arranged-hero.sd-hero-reverse .sd-arranged-copy{grid-column:2;grid-row:1}
.site-fluid .hero.sd-arranged-hero.sd-hero-reverse>:is(.hero-media,.sd-digital-stage){grid-column:1;grid-row:1}
}
@media(max-width:780px){
.site-fluid .hero.sd-arranged-hero{grid-template-columns:minmax(0,1fr)}
.site-fluid .sd-hero-spotlight>.hero-media{aspect-ratio:4/3}
}
.site-fluid.sd-niche-shop #shop .product .pbody{display:flex;flex:1;flex-direction:column;align-items:flex-start;gap:6px}
.site-fluid.sd-niche-shop #shop .product .pbody :is(p,h3){margin:0}
.site-fluid.sd-niche-shop #shop .product .pbody .shop-links{margin-top:auto;padding-top:6px}
.site-fluid.sd-niche-shop #shop .product .pbody .btn{min-height:42px}
</style><style id="site-visual-theme">${theme}${imageEdges||''}${gradientCss}${nightTheme}${headerTheme}</style></head><body class="site-fluid ${['pearl','lagoon','sunset'].includes(c.sitePriceCardPalette)?'sd-price-palette-'+c.sitePriceCardPalette+' ':''}${typeStyle?'sd-niche-typography ':''}${typeShopKey?'sd-niche-shop sd-shop-'+typeShopKey+' ':''}${portfolio?'sd-niche-portfolio ':''}${heroDepth?'sd-depth-'+heroDepth+' ':''}${digitalLook?'sd-digital sd-digital-'+digitalLook+' ':''}${b2bComposition?'site-b2b-composition sd-b2b-'+b2bComposition+' ':''}${b2bCardShape?'sd-b2b-shape-'+b2bCardShape+' ':''}${b2bHeroSide?'site-b2b-hero-'+b2bHeroSide+' ':''}${b2bRefined?'site-b2b-refined ':''}${layoutFamily?'site-layout site-layout-family-'+layoutFamily:''} portfolio-look-${portfolioLook||'default'} ${role?`site-role site-role-${starter?.role||"custom"} site-role-layout-${v}`:''} site-starter-${starter?.id||'none'} site-direction-${directionId} site-shop-${shop?.key||'none'} site-card-finish-${cardFinish} hero-focal-${heroFocus} site-button-${['gloss','clay','quiet','liquid-glass','raised-outline'].includes(c.siteButtonLook)?c.siteButtonLook:'default'} site-portrait-grid-${portfolio&&['portrait','uncropped'].includes(c.sitePortraitGrid)?c.sitePortraitGrid:'default'} site-menu-font-${menuType} site-card-size-${compactCards?'compact':'regular'} hero-frame-${heroFrame||'default'} site-shape-${shape} site-depth-${c.siteCardDepth==='raised'?'raised':c.siteCardDepth==='flat'?'flat':'lite'}">`;
    const layout=['split','centered','catalog'][v];
    const navLinks=[['index.html','Home'],['about.html','About'],...(role?[['work.html',role.page]]:b2bPlan?[['index.html#features',b2bPlan.nav]]:storefrontLink?[['index.html#shop',shop?.nav||'Shop']]:b2b||portfolio||lead?[['index.html#features',personal?'Experience':portfolio&&portfolioMode!=='freelance'?'Work':lead?'Benefits':'Services']]:[['index.html#features','Features']]),...(!b2c||b2cContactConfigured?[['contact.html','Contact']]:[]),...(commerce?[['cart.html','Cart'],...(page==='checkout'?[['checkout.html','Checkout']]:[])]:[]),...(c.siteDetails==='show'?[['index.html#features','Details']]:[]),...customPages.map(p=>[p.file,p.title])];
    const linkMarkup=(h,t)=>{const active=openCustom?.file===h||Object.hasOwn({index:'index.html',about:'about.html',contact:'contact.html',work:'work.html',cart:'cart.html',checkout:'checkout.html'},page)&&({index:'index.html',about:'about.html',contact:'contact.html',work:'work.html',cart:'cart.html',checkout:'checkout.html'}[page]===h);return `<a href="${h}"${active?' class="on" aria-current="page"':''}>${esc(t)}</a>`;};
    const menu=navLinks.map(([href,label])=>`<li>${linkMarkup(href,label)}</li>`).join('');
    const b2bHeaderAction=b2bRefined?(booking!=='contact.html'?'Book a consultation':b2bPlan?(c.cta||'Send an inquiry'):'Request a meeting'):'';
    const nav=`<nav class="nav-${layout} site-nav site-nav-${navMode}${navPresentation?' sd-nav-'+navPresentation:''}${(b2b||b2bRefined)&&page==='index'?' site-nav-single-cta':''}" aria-label="Main navigation"><div class="wrap"><a class="brand" href="index.html">${brandIcon}<span>${esc(c.brand)}</span></a><ul class="site-menu">${menu}</ul><details class="site-drawer"><summary aria-label="Open navigation"><span aria-hidden="true">☰</span> Menu</summary><ul>${menu}</ul></details>${commerce?'<a class="btn" data-cart-link href="cart.html">Cart (0)</a>':b2bRefined?`<a class="btn" href="${esc(booking)}">${esc(b2bHeaderAction)}</a>`:b2b?`<a class="btn" href="${esc(booking)}">${booking==='contact.html'?'Request a meeting':'Book a meeting'}</a>`:(b2c&&(storefrontLink&&navMode==='wrap'||!storefrontLink&&!b2cContactConfigured))?'':`<a class="btn" href="${storefrontLink?'index.html#shop':'contact.html'}">${storefrontLink?(shop?.nav||'Shop'):b2c?'Contact':'Get started'}</a>`}</div></nav>`;
    const footerEmail=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.siteFooterEmail||'')?String(c.siteFooterEmail).slice(0,120):'';
    const footLegal=[...legalTargets(c),...shopPolicies];
    const footWhatsApp=String(c.siteWhatsApp||'').trim().replace(/[+() .-]/g,'');
    const footContactEmail=b2cEmail?`<a href="mailto:${esc(b2cEmail)}">${esc(b2cEmail)}</a>`:'';
    const footPhone=b2cPhone?`<a href="tel:${esc(phoneNum)}">${esc(b2cPhone)}</a>`:'';
    const footWhatsapp=b2cWhatsapp?`<a href="https://wa.me/${b2cWhatsappDigits}" rel="noopener noreferrer">WhatsApp</a>`:'';
    const footAddress=b2cAddress?`<p class="site-footer-note">${esc(b2cAddress)}</p>`:'';
    const storeNav=[['index.html','Home'],['about.html','About'],...(storefrontLink?[['index.html#shop',shop?.nav||'Shop']]:[]),...customPages.map(p=>[p.file,p.title])];
    const commerceFooter=`<footer class="site-footer site-footer-commerce" style="--footer-tail:${2+(b2cContactConfigured?1:0)+(b2cSocial.length?1:0)-1}"><div class="wrap"><div class="site-footer-main"><div><p class="site-footer-logo">${logoSrc?`<img class="brand-logo" src="${esc(logoSrc)}" alt="">`:''}<strong>${esc(c.brand)}</strong></p>${c.siteFooterText?`<p class="site-footer-note">${esc(String(c.siteFooterText).slice(0,250))}</p>`:''}</div><div class="site-footer-links"><b class="site-footer-caption">Explore</b><div class="site-footer-nav" role="group" aria-label="Footer links">${storeNav.map(([h,t])=>linkMarkup(h,t)).join('')}</div></div>${b2cContactConfigured?`<div class="site-footer-contact"><b class="site-footer-caption">Contact</b>${footContactEmail}${footPhone}${footWhatsapp}${footAddress}${hasSiteOrderContact&&!b2cWhatsapp?`<a href="contact.html">Order enquiries</a>`:''}</div>`:''}${b2cSocial.length?`<div class="site-footer-links"><b class="site-footer-caption">Follow</b><div class="site-footer-nav" role="group" aria-label="Social profiles">${b2cSocial.map(([label,,href])=>`<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`).join('')}</div></div>`:''}</div><div class="site-footer-legal"><span>© ${year} ${esc(c.brand)}</span>${footLegal.length?`<div class="site-footer-nav" role="group" aria-label="Policies">${footLegal.map(x=>`<a href="${esc(x.link)}"${page===x.page&&!x.url?' aria-current="page"':''}>${esc(x.title)}</a>`).join('')}</div>`:''}</div></div></footer>`;
    const footer=b2c?commerceFooter+script+'</body></html>':`<footer class="site-footer${footerStyle?' site-footer-b2b-'+footerStyle:''}"><div class="wrap"><div class="site-footer-main"><div><p class="site-footer-logo">${logoSrc?`<img class="brand-logo" src="${esc(logoSrc)}" alt="">`:''}<strong>${esc(c.brand)}</strong></p>${c.siteFooterText?`<p class="site-footer-note">${esc(String(c.siteFooterText).slice(0,250))}</p>`:''}</div><div class="site-footer-links"><b>Explore</b><div class="site-footer-nav" aria-label="Footer navigation">${navLinks.filter(([h])=>!h.includes('#')||b2b||b2bPlan).map(([h,t])=>linkMarkup(h,t)).join('')}</div></div>${footerEmail||(c.siteFooterWhatsapp==='show'&&/^[1-9]\d{7,14}$/.test(footWhatsApp))?`<div class="site-footer-contact"><b>Contact</b>${footerEmail?`<a href="mailto:${esc(footerEmail)}">${esc(footerEmail)}</a>`:''}${c.siteFooterWhatsapp==='show'&&/^[1-9]\d{7,14}$/.test(footWhatsApp)?`<a href="https://wa.me/${footWhatsApp}" rel="noopener noreferrer">WhatsApp</a>`:''}</div>`:''}${socialLinks.length?`<div class="social-links" aria-label="Social profiles">${socialLinks.map(([label,icon,href])=>`<a href="${esc(href)}" aria-label="${esc(label)}" title="${esc(label)}" target="_blank" rel="noopener noreferrer">${esc(icon)}</a>`).join('')}</div>`:''}</div><div class="site-footer-legal"><span>© ${year} ${esc(c.brand)}</span>${footLegal.length?`<div class="site-footer-nav">${footLegal.map(x=>`<a href="${esc(x.link)}"${page===x.page&&!x.url?' aria-current="page"':''}>${x.title}</a>`).join('')}</div>`: ''}</div></div></footer>${script}</body></html>`;
    const quotes = c.siteTestimonial?`<section class="quotes" id="testimonials"><div class="wrap"><div class="eyebrow">Testimonial</div><figure class="card"><blockquote>${esc(String(c.siteTestimonial).slice(0,800))}</blockquote>${c.siteTestimonialBy?`<cite>${esc(String(c.siteTestimonialBy).slice(0,120))}</cite>`:''}</figure></div></section>`:''; // Historical layouts included demo endorsements. Never ship those as public claims.
    const faqHtml = faq.length ? `<section id="faq"><div class="wrap"><div class="eyebrow">FAQ</div><h2>Questions, answered.</h2>${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div></section>`:'';
    const ctaBand = b2c&&!b2cContactConfigured?'':`<section><div class="wrap"><div class="cta-band"><div><h2>Ready when you are.</h2><p>${b2b?'Tell us what you would like to discuss.':'Get in touch to ask a question.'}</p></div><a class="btn" href="${b2b?esc(booking):'contact.html'}">${b2b?'Request a meeting':'Contact us'} →</a></div></div></section>`;
    const contactList = `<ul class="info"><li>${iconSvg('mail', pal.p, pal.a, pal.s)}<a href="mailto:${mail}">${mail}</a></li><li>${iconSvg('phone', pal.p, pal.a, pal.s)}+1 (555) 010-2030</li><li>${iconSvg('pin', pal.p, pal.a, pal.s)}Studio 4, Market Street</li></ul>`;
    const form = `<form class="card" action="mailto:${mail}" method="post" enctype="text/plain"><label>Your name<input name="name" autocomplete="name" required></label><label>Email address<input name="email" type="email" autocomplete="email" required></label><label>Message<textarea name="message" required></textarea></label><button class="btn" type="submit">Send message</button></form>`;
    if(openCustom){
      const customArt=c.siteFeatureMedia==='show'?S.b2bCardArtwork?.(c,openCustom.slug==='freight-and-warehousing'?1:openCustom.slug==='shipment-enquiries'?2:-1):null;
      const paragraphs=openCustom.content.split(/\n\s*\n/).map(text=>`<p>${esc(text)}</p>`).join('');
      return head(openCustom.title+' | '+c.brand)+nav+`<main class="wrap site-custom-page"><header class="page-hero"><h1>${esc(openCustom.title)}</h1></header><section class="site-custom-content" aria-label="${esc(openCustom.title)}">${customArt?img(customArt,'sd-b2b-page-art',customArt.label):''}${paragraphs}</section></main>`+footer;
    }
    if(page==='privacy'||page==='terms'){
      const name=page==='privacy'?'Privacy notice':'Terms of use';
      const intro=page==='privacy'?'Describe what information this site collects, why it is used, and how visitors can ask about it.':'Describe the terms that apply to your website, services or products.';
      const sections=page==='privacy'?[['Information you collect','Add the information visitors actually provide, if any.'],['Use and storage','Describe how information is used, stored and shared, if applicable.'],['Cookies and tracking','Describe only the tools the finished site actually uses.']]:[['Using this website','Add the terms for visiting the site and using your materials.'],['Products and services','Add the terms that apply to your offers, when relevant.'],['Orders, delivery and changes','Add your actual process, if applicable; do not publish placeholders.']];
      return head(name+' | '+c.brand)+nav+`<main class="wrap"><header class="page-hero"><div class="eyebrow">Website information</div><h1>${name}</h1><p>Template draft. Review and replace this example text before publishing.</p><p>${intro}</p></header><section><div class="grid">${sections.map(([title,body])=>`<article class="card"><h2>${title}</h2><p>${body}</p></article>`).join('')}</div><p><a href="contact.html">Contact ${esc(c.brand)}</a></p></section></main>`+footer;
    }
    if(commerce&&(page==='cart'||page==='checkout')){
      const isCart=page==='cart';
      return head(isCart?'Cart':'Checkout')+nav+`<main class="wrap"><header class="page-hero"><div class="eyebrow">Order review</div><h1>${isCart?'Your cart':'Checkout summary'}</h1><p>No online payment is collected.</p></header><section class="card"><div id="cartRows"></div><p><strong>Subtotal:</strong> <span id="cartTotal"></span></p><p>Shipping and taxes are not calculated here.</p><div class="actions"><a class="btn ghost" data-site-home href="index.html">Continue shopping</a>${isCart?'<a class="btn" data-cart-next href="checkout.html" hidden>Review checkout</a>':'<a class="btn" data-cart-order hidden rel="noopener noreferrer">Ask about this order on WhatsApp</a>'}</div><p id="cartStatus" role="status"></p></section></main>`+footer;
    }
    const roleWork=()=>{const work=(Array.isArray(c.siteGallery)?c.siteGallery:[]).filter(p=>p?.src).slice(0,12);
      const figures=work.map((p,i)=>`<figure class="card">${img(p,'',p.label||'Work sample '+(i+1))}${entries[i]?.title?`<figcaption>${esc(entries[i].title)}</figcaption>`:''}</figure>`).join('');
      const notes=entries.filter(e=>e?.title).map(e=>`<article class="card"><h3>${esc(e.title)}</h3>${e.detail?`<p>${esc(e.detail)}</p>`:''}</article>`).join('');
      return `${figures?`<div class="grid role-work-images">${figures}</div>`:''}${notes?`<div class="grid role-work-notes">${notes}</div>`:''}`;
    };
    if(role&&page==='work')return head(role.page+' | '+c.brand)+nav+`<main class="wrap"><header class="page-hero"><div class="eyebrow">${esc(c.brand)}</div><h1>${esc(role.page)}</h1></header><section class="work-gallery role-work">${roleWork()}</section></main>`+footer;
    if(role&&page==='contact')return head('Contact '+c.brand)+nav+`<main class="wrap"><header class="page-hero"><h1>Contact ${esc(c.brand)}</h1></header>${/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email||'')&&c.email!=='hello@example.com'?`<section><a class="btn" href="mailto:${mail}">Send an email</a></section>`:''}</main>`+footer;
    if(portfolio&&page==='about'){
      return head('About '+c.brand)+nav+`<main class="wrap"><header class="page-hero"><div class="eyebrow">About</div><h1>${esc(c.brand)}</h1><p>${esc(c.description)}</p></header>${showAbout&&photo2?`<section><div class="about"><div class="media">${img(photo2,'','About '+c.brand)}</div></div></section>`:''}</main>`+footer;
    }
    if(b2bPlan&&page==='about'){
      return head('About '+c.brand)+nav+`<main class="wrap"><header class="page-hero"><div class="eyebrow">${esc(b2bPlan.eyebrow)}</div><h1>${esc(c.brand)}</h1><p>${esc(c.description)}</p></header>${showAbout&&photo2?`<section><div class="about"><div class="media">${img(photo2,'','About '+c.brand)}</div></div></section>`:''}<section class="site-custom-content"><a class="btn" href="${esc(booking)}">${booking==='contact.html'?'Send an inquiry':'Book a consultation'}</a></section></main>`+footer;
    }
    if(shop&&page==='about'){
      const [title,note]=({
        retail:['Everyday essentials, made easy to compare','Browse the collection for materials, specifications and available options. Each item has its own page so you can compare the details that matter.'],
        skincare:['A closer look at the routine','Explore each product’s role in a routine. Open the item page for ingredients, directions and product-specific cautions where supplied.'],
        restaurant:['Know what’s on the menu','Browse dishes and open each item for ingredients and portion details. Check the allergen information before choosing a dish.'],
        textile:['Find the right fabric for your project','Compare composition, width and care in the collection. Open a fabric for the available sizes and finish details.'],
        furniture:['Consider the piece in your space','Compare dimensions, materials and finishes before choosing a piece. Open each item for specifications and any available delivery information.'],
        digital:['Find the right files for your project','Open a kit to check what is included, the file formats it uses and the applicable usage terms before choosing.']
      })[shop.key];
      return head('About '+c.brand)+nav+`<main class="wrap"><header class="page-hero"><div class="eyebrow">About</div><h1>${esc(c.brand)}</h1><p>${esc(c.description)}</p></header><section class="site-custom-content"><h2>${esc(title)}</h2><p>${esc(note)}</p>${storefrontLink?`<a class="btn" href="index.html#shop">${esc(shop.cta)}</a>`:''}</section></main>`+footer;
    }
    if (page === 'about') {
      const values = [['Craft', 'We sweat the details so every touchpoint feels considered.', 'diamond'], ['Clarity', 'Simple, honest communication from first idea to launch.', 'bulb'], ['Care', 'Built around real people, their goals and their time.', 'heart']];
      const team = [['Jordan Avery', 'Founder & Creative Director'], ['Mia Chen', 'Head of Design'], ['Leo Martins', 'Client Success']];
      return head(`About ${c.brand}`) + nav + `<header class="wrap page-hero"><div class="eyebrow">About us</div><h1>The story behind ${esc(c.brand)}.</h1><p>${esc(c.description)}</p></header>
<section><div class="wrap about">${showAbout?`<div class="media">${img(photo2, '', 'About ' + c.brand)}</div>`:''}<div><div class="eyebrow">Our story</div><h2>Made for ${esc(c.audience || 'people who care about quality')}.</h2><p>${esc(c.brand)} started with a simple idea: great design should be accessible, practical and genuinely beautiful. Today we help ${esc(c.audience || 'our customers')} launch faster and look exceptional.</p><p>We combine thoughtful strategy with craft, so the result feels considered from the first click to the last.</p>${b2b||b2c?'':`<div class="stats"><div><b>10k+</b><span>Happy customers</span></div><div><b>4.9/5</b><span>Average rating</span></div><div><b>24h</b><span>Support response</span></div></div>`}</div></div></section>
<section class="values"><div class="wrap"><div class="eyebrow">Our values</div><h2>What we stand for.</h2><div class="grid">${values.map(([t, d, ic]) => `<article class="card"><div class="badge">${icon3d(ic, pal)}</div><h3>${t}</h3><p>${d}</p></article>`).join('')}</div></div></section>
${b2b||b2c?'':`<section><div class="wrap"><div class="eyebrow">Team</div><h2>The people behind the work.</h2><div class="team">${team.map(([n, r]) => `<div class="card member"><div class="avatar">${esc(S.initials(n))}</div><h3>${n}</h3><p>${r}</p></div>`).join('')}</div><p style="margin-top:14px;font-size:.85rem">Sample team — replace with your real team.</p></div></section>`}${quotes}${ctaBand}` + footer;
    }
    if(personal&&page==='contact')return head('Contact '+c.brand)+nav+`<main class="wrap"><header class="page-hero"><div class="eyebrow">Contact</div><h1>Get in touch</h1><p>For study, work, or collaboration inquiries.</p></header><section>${c.email&&c.email!=='hello@example.com'?`<a class="btn" href="mailto:${mail}">Email ${esc(c.brand)}</a>`:''}</section></main>`+footer;
    if(b2c&&page==='contact'){
      const actions=`${b2cEmail?`<a class="btn ghost" href="mailto:${esc(b2cEmail)}">Send an email</a>`:''}${b2cPhone?`<a class="btn ghost" href="tel:${esc(phoneNum)}">Call ${esc(b2cPhone)}</a>`:''}${hasSiteOrderContact?`<a class="btn ghost" href="${esc(contactDestination.href)}" rel="noopener noreferrer">${esc(contactDestination.label)}</a>`:footWhatsapp}`;
      return head('Contact '+c.brand)+nav+`<main class="wrap commerce-contact"><header class="page-hero"><div class="eyebrow">Contact</div><h1>${esc(c.brand)}</h1><p>${b2cContactConfigured?'Choose a contact option for a product or order question.':'Contact details are not listed here. You can still browse the collection.'}</p></header><section><div class="shop-links">${actions}${storefrontLink?`<a class="btn ghost" href="index.html#shop">Back to ${esc((shop?.nav||'shop').toLowerCase())}</a>`:'<a class="btn ghost" href="index.html">Back to home</a>'}</div>${footAddress}</section>${faqHtml}</main>`+footer;
    }
    if((studio||showcase||warm||b2b||b2bPlan)&&page==='contact'){
      const email=realMail(c.siteFooterEmail)||realMail(c.email);
      return head('Contact '+c.brand)+nav+`<main class="wrap"><header class="page-hero"><div class="eyebrow">Contact</div><h1>Talk with ${esc(c.brand)}.</h1></header>${email||b2bPlan&&(booking!=='contact.html'||!email)?`<section class="site-custom-content">${email?`<a class="btn" href="mailto:${esc(email)}">Send an email</a>` :''}${b2bPlan&&booking!=='contact.html'?`<a class="btn ghost" href="${esc(booking)}">Book a consultation</a>` :''}${b2bPlan&&!email&&booking==='contact.html'?'<p>Contact details are not listed on this site.</p>':''}</section>`:''}${faqHtml}</main>`+footer;
    }
    if (page === 'contact') {
      return head(`Contact ${c.brand}`) + nav + `<header class="wrap page-hero"><div class="eyebrow">Contact us</div><h1>Let’s talk.</h1><p>Questions, custom work or partnerships — send a message and we’ll reply within one business day.</p></header>
<section id="contact"><div class="wrap contact"><div><h2>Get in touch</h2><p>Prefer email or a call? Reach us directly.</p>${contactList}<div class="hours"><div><b>Mon – Fri</b><span>9:00 – 18:00</span></div><div><b>Saturday</b><span>10:00 – 14:00</span></div><div><b>Sunday</b><span>Closed</span></div></div></div>${form}</div></section>
<section><div class="wrap"><div class="map" role="img" aria-label="Map placeholder — replace with your location">${iconSvg('pin', pal.p, pal.a, '#ffffff').replace('class="ic"', 'class="ic pin"')}</div></div></section>${faqHtml}` + footer;
    }
    const prods = (portfolio?[]:Array.isArray(c.products) ? c.products.map(p=>p||{}) : commerce || b2c ? [] : [['Signature Kit', '$49', '$69'], ['Starter Pack', '$29', ''], ['Pro Bundle', '$99', '$129'], ['Gift Card', '$25', '']].map(([name, price, old], i) => ({ name, price, old, photo: (c.photos || [])[i + 1] }))).slice(0, 12);
    const productCards=prods.map((pr,i)=>({pr,i})).filter(x=>!(showcase||shop)||typeof x.pr.name==='string'&&!!x.pr.name.trim());
    const productArt=(pr)=>{const visual=!pr.photo&&starter&&pr.starterArt===starter.art&&S.starterIllustration(pr.starterArt,pr.starterArtIndex);return visual?`<div class="starter-artwork">${visual}<span>Sample illustration · replace with your product</span></div>`:img(pr.photo,'',pr.name);};
    const orderAction=(pr,i)=>{
      const dest=productDestination(c,pr.name),cart=commerce&&cartProducts.some(x=>x.id===i);
      if(b2c&&!cart&&dest.href==='contact.html'&&!b2cContactConfigured)return '';
      return cart?`<button class="btn" type="button" data-cart-add="${i}">Add to cart</button>`:
       `<a class="btn" href="${esc(dest.href)}"${c.siteOrderMode&&dest.href!=='contact.html'?' target="_blank" rel="noopener noreferrer"':''}>${esc(dest.label)}</a>`;
    };
    const demoAmounts=({digital:[950,1450,2100],retail:[1250,1850,2450],skincare:[1450,2100,2800],restaurant:[490,690,890],textile:[1650,2300,3100],furniture:[18900,27500,34900]})[shop?.key]||[];
    const showDemoPrice=c.siteDemoPricing==='demo'&&!!c.siteStarter&&!!shop;
    const priceMarkup=(pr,i)=>{
      const value=String(pr.price??'').trim();
      if(!value)return showDemoPrice&&demoAmounts[i]&&pr.starterArt?`<div class="sd-demo-price"><span class="pprice">${esc(currency)} ${new Intl.NumberFormat('en-US').format(currency==='PKR'?demoAmounts[i]:Math.max(1,Math.round(demoAmounts[i]/100)))}</span><small>Sample price</small></div>`:'';
      return `<div><span class="pprice">${esc((shop||commerce)&&orderPrice(value)!==null?currency+' '+value:value)}</span>${pr.old?`<span class="old">${esc(pr.old)}</span>`:''}</div>`;
    };
    const hasProductArt=pr=>pr.photo||(starter&&pr.starterArt===starter.art)||(!b2c&&c.siteProductImages!=='none');
    const policyLinks=shopPolicies.length?`<div class="shop-policies" aria-label="Store policies">${shopPolicies.map(p=>`<a href="${esc(p.file)}">${esc(p.title)}</a>`).join('')}</div>`:'';
    if(openShopPolicy){
      const title=openShopPolicy.title;
      return head(title+' | '+c.brand)+nav+`<main class="wrap shop-policy"><header class="page-hero"><div class="eyebrow">${esc(c.brand)}</div><h1>${esc(title)}</h1></header><section class="card"><p>${esc(openShopPolicy.content)}</p><a href="index.html#shop">Return to the collection</a></section></main>`+footer;
    }
    if(openProduct){
      const pr=prods[openProduct.i];
      const details=shop.fields.map((title,j)=>[title,String(pr['shopDetail'+(j+1)]??'').trim().slice(0,1600)]).filter(([,text])=>text);
      const media=hasProductArt(pr)?`<div class="shop-detail-media">${productArt(pr)}</div>`:'';
      return head(openProduct.title+' | '+c.brand)+nav+`<main class="wrap"><header class="page-hero"><a href="index.html#shop">← Back to ${esc(shop.nav.toLowerCase())}</a><h1>${esc(openProduct.title)}</h1></header><section class="shop-product-detail${media?'':' shop-detail-no-media'}">${media}<div class="shop-detail-copy"><p>${esc(pr.description||'')}</p>${priceMarkup(pr,openProduct.i)}${details.length?`<dl>${details.map(([title,text])=>`<dt>${esc(title)}</dt><dd>${esc(text)}</dd>`).join('')}</dl>`:''}<div class="shop-links">${orderAction(pr,openProduct.i)}</div>${policyLinks}<p id="cartStatus" role="status"></p></div></section></main>`+footer;
    }
    const productCardsHtml=productCards.map(({pr,i})=>{
      const details=shopProducts.find(p=>p.i===i),dest=productDestination(c,pr.name),href=details?.file||dest.href;
      const image=hasProductArt(pr)?`<div class="pimg">${c.siteCardLink==='image'?`<a href="${esc(href)}" aria-label="${esc((details?'View details: ':dest.label+' ')+pr.name)}">${productArt(pr)}</a>`:productArt(pr)}</div>`:'';
      const action=details?`<a class="btn" href="${esc(details.file)}">View details</a>${commerce&&cartProducts.some(x=>x.id===i)?orderAction(pr,i):''}`:orderAction(pr,i);
      const features=pricingCards?String(pr.shopDetail1||'').split(/\r?\n/).map(v=>v.trim().replace(/^[-•]\s+/,'')).filter(Boolean).slice(0,3):[];
      const pricingFeatures=features.length?`<ul class="sd-price-features">${features.map(v=>`<li>${esc(v)}</li>`).join('')}</ul>`:'';
      if(pricingCards)return `<article class="product sd-price-card">${image}<div class="pbody"><h3>${esc(pr.name)}</h3>${priceMarkup(pr,i)}${pr.description?`<p>${esc(pr.description)}</p>`:''}${pricingFeatures}<div class="shop-links">${action}</div></div></article>`;
      return `<article class="product">${image}<div class="pbody"><h3>${esc(pr.name)}</h3><p>${esc(pr.description||(!commerce&&!b2c?entries[i % entries.length].detail:''))}</p>${priceMarkup(pr,i)}<div class="shop-links">${action}</div></div></article>`;
    }).join('');
    const products=(showcase||shop)&&!productCards.length?'':`<section id="shop"><div class="wrap"><div class="eyebrow">${portfolio?'Services':shop?.nav||'Shop'}</div><h2>${portfolio?'Ways to work together.':shop?.shop||(showcase?'Product collection':b2c?'Shop products.':'Bestsellers.')}</h2>${shop?`<p class="shop-nav-note">${esc(shop.lead)}</p>`:''}<div class="products products-${layout} site-display-${productStyle}"${productStyle==='slides'?' tabindex="0" aria-label="Products: scroll to browse"':''}>${productCardsHtml}</div><p id="cartStatus" role="status"></p>${policyLinks}${showcase||shop?'':'<p style="margin-top:12px;font-size:.85rem">Click a product photo or price in ✎ Edit mode to change it.</p>'}</div></section>`;
    const homeSections = { hero: null, logos: null, features: null, products, about: null, quotes, pricing: null, faq: faqHtml, cta: ctaBand };
    return head(`${c.brand} — ${c.headline}`) + nav + (() => {
      const parts = {};
      const leadHref=role?'work.html':b2b||b2bPlan?booking:storefrontLink?'index.html#shop':'contact.html';
      const leadLabel=b2bPlan?(booking!=='contact.html'?'Book a consultation':c.cta||'Send an inquiry'):role?'View '+role.page.toLowerCase():studio?(booking!=='contact.html'?'Book a consultation':'Send an inquiry'):b2b?(booking==='contact.html'?'Request a meeting':'Book a meeting'):storefrontLink?(shop?.cta||(showcase?'Browse products':'Shop products')):b2c?'Get in touch':portfolio&&(!c.cta||c.cta==='Explore the collection')?'Get in touch':c.cta;
      const intro=`<div class="eyebrow">${esc(c.audience)}</div><h1>${esc(c.headline)}</h1>`;
      const details=`<p>${esc(c.description)}</p>${poster&&price&&!showcase&&!studio?`<p class="hero-price">${esc(price)}</p>`:''}<div class="actions"><a class="btn" href="${esc(leadHref)}">${esc(leadLabel)} →</a>${quiet||studio||showcase?'':`<a class="btn ghost" href="about.html">${warm?'About my work':'About us'}</a>`}</div>`;
      const copy=intro+details;
      const heroMedia=showHero?portraitGrid?`<div class="hero-media portrait-grid"${personal?' data-personal-hero=""':''}>${photo?img(photo,'portrait-user-photo',c.brand||'Portfolio photo'):''}${String(c.sitePortraitLabel??'Portfolio').trim()?`<span class="portrait-grid-label">${esc(String(c.sitePortraitLabel??'Portfolio').slice(0,64))}</span>`:''}</div>`:`<div class="hero-media"${personal?' data-personal-hero=""':''}>${photo?img(photo,personal?(c.siteProfilePhoto?'profile-photo':'portfolio-artwork'):'',personal?(c.siteProfilePhoto?'Photo of '+c.brand:'Portfolio artwork'):c.headline):coverArt()}</div>`:'';
      const actual=c.products?.[0], picked=actual?.name||c.brand, pickedPrice=actual?.price||price;
      const call=productDestination(c,picked), catalogPreview=!showcase&&!portfolio&&!b2b&&pickedPrice?`<div class="catalog-product"><div><strong>${esc(picked)}</strong><br>${esc(pickedPrice)}</div><a class="btn" href="${esc(call.href)}">${esc(call.label)}</a></div>`:'';
      const digitalTiles=productCards.slice(0,digitalLook==='vision'?4:3).map(({pr,i})=>{
        const link=shopProducts.find(route=>route.i===i)?.file||'index.html#shop';
        return `<a class="sd-digital-tile sd-tile-${i%4}" href="${esc(link)}"><span class="sd-tile-charm" aria-hidden="true"></span><span class="sd-tile-label">${esc(pr.name)}</span></a>`;
      }).join('');
      const digitalStage=!showHero?'':photo?`<div class="sd-digital-stage sd-digital-custom-photo">${heroMedia}</div>`:digitalLook==='citrus'
        ?`<div class="sd-digital-stage sd-citrus-sculpture" role="img" aria-label="Decorative orange-toned studio shapes"><span></span><span></span><span></span></div>`
        :`<div class="sd-digital-stage" aria-label="Collection previews">${digitalTiles||'<span class="sd-digital-placeholder" aria-hidden="true"></span>'}</div>`;
      const arrangedVisual=showHero?(digitalLook?digitalStage:heroMedia):'';
      parts.hero = heroComposition?`<header class="wrap hero sd-arranged-hero sd-hero-${heroComposition}${showHero?'':' no-hero-media'}" id="top"><div class="sd-arranged-copy">${copy}</div>${arrangedVisual}</header>`:digitalLook?`<header id="top" class="wrap hero sd-digital-hero${showHero?'':' sd-digital-text-only'}"><div class="sd-digital-copy">${copy}</div>${digitalStage}</header>`:b2bComposition?`<header class="wrap hero sd-b2b-hero${showHero?'':' no-hero-media'}" id="top"><div class="sd-b2b-copy">${copy}</div>${heroMedia}</header>`:heroOverlay?`<header class="wrap hero hero-overlay${poster?' editorial-poster':''}" id="top">${heroMedia}<div class="overlay-copy">${copy}</div></header>`:poster
        ? `<header class="wrap hero editorial-poster hero-poster-grid${showHero?'':' no-hero-media'}" id="top"><div class="poster-lead">${intro}</div>${heroMedia}<div class="poster-details">${details}${catalogPreview&&!price?catalogPreview:''}</div></header>`
        : v===1
        ? `<header class="wrap hero${showHero?'':' no-hero-media'} hero-editorial" id="top">${heroMedia}<div class="editorial-intro">${copy}</div></header>`
        : v===2
          ? `<header class="wrap hero${showHero?'':' no-hero-media'} hero-catalog" id="top"><div>${copy}</div><div class="catalog-rail">${heroMedia}${catalogPreview}</div></header>`
          : `<header class="wrap hero${showHero?'':' no-hero-media'} hero-split" id="top"><div>${copy}</div>${heroMedia}</header>`;
      if(heroDepth&&showHero)parts.hero=parts.hero.replace(/<\/header>$/, '<span class="sd-hero-depth" aria-hidden="true"><i></i><i></i></span></header>');
      parts.logos = `<div class="logos"><div class="wrap"><span>Northwind</span><span>Lumen</span><span>Atlas &amp; Co</span><span>Veridian</span><span>Kestrel</span></div></div>`;
      const serviceMedia=(i)=>{
        if(!((c.category==='business'&&c.siteMarket!=='b2c')||b2bPlan)||c.siteFeatureMedia!=='show')return '';
        const custom=c.siteGallery?.[i];
        if(custom?.src)return img(custom,'service-card-media',custom.label||entries[i]?.title||'Service image');
        const nicheSample=S.b2bCardArtwork?.(c,i);
        if(nicheSample&&nicheSample.src!==photo?.src&&nicheSample.src!==sampleCover?.src)return img(nicheSample,'service-card-media',nicheSample.label);
        if(i!==0||!b2bRefined)return '';
        const choice={'creative-agency':'gallery','property-advisory':'real-estate','builders-development':'courtyard-bento'}[b2bPlan?.id];
        const sample=choice?S.siteStarterCover?.({...c,siteStarter:choice,siteVisualSample:choice}):null;
        if(!sample||sample.src===sampleCover?.src)return '';
        return sample?`<div class="service-card-media" role="img" aria-label="${esc(sample.label)}" style="background-image:url('${sample.src}');background-position:${sample.focus}"></div>`:'';
      };
      parts.features = `<section id="features"><div class="wrap"><div class="eyebrow">${b2bPlan?esc(b2bPlan.eyebrow):portfolio ? 'Selected work' : b2b?'Professional services':'Features'}</div><h2>${b2bPlan?esc(b2bPlan.heading):portfolio ? 'Projects with purpose.' : b2b?'How we can help.':'Everything you need, beautifully done.'}</h2><div class="grid">${entries.map((e, i) => `<article class="card">${serviceMedia(i)}<div class="badge">${icon3d(icons[i], pal)}</div><h3>${esc(e.title)}</h3><p>${esc(e.detail)}</p></article>`).join('')}</div></div></section>`;
      if(personal)parts.features=parts.features.replace('Selected work','Portfolio').replace('Projects with purpose.',quiet?'Projects and skills':'Experience and projects');
      if(studio)parts.features=parts.features.replace('How we can help.','Services at a glance.');
      if(portfolioMode==='gallery'||portfolioMode==='showcase'){
        const work=Array.isArray(c.siteGallery)?c.siteGallery.slice(0,12).filter(x=>x?.src):[];
        parts.features=`<section id="features" class="work-gallery"><div class="wrap"><div class="eyebrow">Portfolio</div><h2>${portfolioMode==='gallery'?'Selected work':'Product showcase'}</h2><div class="grid">${work.map((p,i)=>`<figure class="card">${img(p,'',p.label||entries[i]?.title||'Work sample '+(i+1))}<figcaption>${esc(entries[i]?.title||'')}</figcaption></figure>`).join('')}</div></div></section>`;
      }else if(portfolioMode==='freelance')parts.features=parts.features.replace('Selected work','Freelance services').replace('Projects with purpose.',warm?'Services and selected work.':'Services I provide.');
      if(warm&&Array.isArray(c.siteGallery)&&c.siteGallery.some(p=>p?.src)){
        const work=c.siteGallery.filter(p=>p?.src).slice(0,12);
        parts.features+=`<section id="case-studies" class="work-gallery"><div class="wrap"><h2>Selected work</h2><div class="grid">${work.map((p,i)=>`<figure class="card">${img(p,'',p.label||'Work sample '+(i+1))}${p.label?`<figcaption>${esc(p.label)}</figcaption>`:''}</figure>`).join('')}</div></div></section>`;
      }
      if(role)parts.features=`<section id="features" class="work-gallery role-work"><div class="wrap"><h2>${esc(role.page)}</h2>${roleWork()}</div></section>`;
      parts.about = `<section id="about"><div class="wrap about">${showAbout?`<div class="media">${img(photo2, '', 'About ' + c.brand)}</div>`:''}<div><div class="eyebrow">About us</div><h2>The story behind ${esc(c.brand)}.</h2><p>${esc(c.description)} ${shop?'Browse the collection for product-specific details.':b2b||b2bPlan?'Explore the service information to see where the work can help.':('Made for '+esc(c.audience||'people who value thoughtful design')+'.')}</p><a class="btn ghost" href="about.html">Read our story →</a></div></div></section>`;
      if(warm||studio||showcase)parts.about=`<section id="about"><div class="wrap about">${showAbout&&photo2?`<div class="media">${img(photo2,'','About '+c.brand)}</div>`:''}<div><div class="eyebrow">About</div><h2>${esc(c.brand)}</h2><p>${esc(c.description)}</p><a class="btn ghost" href="about.html">Read more →</a></div></div></section>`;
      if(personal)parts.about=`<section id="about"><div class="wrap"><div class="eyebrow">About</div><h2>${esc(c.brand)}</h2><p>${esc(c.description)}</p><a class="btn ghost" href="about.html">Read more →</a></div></section>`;
      parts.pricing = `<section id="pricing"><div class="wrap"><div class="eyebrow">Pricing</div><h2>Simple, honest pricing.</h2><div class="grid">${[['Starter', '$19', ['Core features', 'Email support']], ['Pro', '$49', ['Everything in Starter', 'Priority support', 'Advanced tools']], ['Studio', '$99', ['Everything in Pro', 'Team seats', 'Custom onboarding']]].map(([n, pr, li], i) => `<div class="card price${i === 1 ? ' hl' : ''}"><h3>${n}</h3><div class="amt">${pr}<small style="font-size:1rem">/mo</small></div><ul>${li.map((x2) => `<li>${x2}</li>`).join('')}</ul><a class="btn" href="contact.html">Choose ${n}</a></div>`).join('')}</div></div></section>`;
      Object.assign(parts, { products, quotes, faq: faqHtml, cta: ctaBand });
      // Each variant uses a different page structure
      const orders = [
        ['hero', 'logos', 'features', 'products', 'about', 'quotes', 'pricing', 'faq', 'cta'],
        ['hero', 'features', 'quotes', 'products', 'about', 'faq', 'cta'],
        ['hero', 'products', 'about', 'logos', 'features', 'pricing', 'quotes', 'faq', 'cta'],
      ];
      const bias={ 'offer-first':['products','features','about','faq'], 'story-first':['about','features','products','faq'], 'faq-first':['features','faq','products','about'],'portfolio-first':['features','about','products','faq'] };
      if(b2bPlan){
        parts['b2b-links']=customPages.length?`<section class="b2b-links" id="pathways"><div class="wrap"><div><h2>${esc(b2bPlan.linkTitle)}</h2><p>${esc(b2bPlan.linkNote)}</p></div><ul class="b2b-path-list">${customPages.slice(0,4).map(p=>`<li><a href="${p.file}">${esc(p.title)} <span aria-hidden="true">→</span></a></li>`).join('')}</ul></div></section>`:'';
      }
      if(digitalLook==='citrus')parts['digital-band']=`<section class="sd-digital-band"><div class="wrap"><strong>${esc(shop.shop)}</strong><a href="${productCards.length?'index.html#shop':'about.html'}">${productCards.length?'Browse the collection':'About the collection'} →</a></div></section>`;
      const order=digitalLook==='citrus'?['hero','digital-band','products','about','features','faq','cta']:shop&&(!c.siteOrderStyle||c.siteOrderStyle===(shop.key==='skincare'?'story-first':'offer-first'))?shop.order:b2bPlan&&!c.siteOrderStyle?b2bPlan.order:portfolioLook?(portfolioLook==='gallery'?['hero','about','features']:['hero','features','about']):role?(v===1?['hero','about','features']:['hero','features','about']):personal?['hero','features','about']:(orderStyle?['hero',...bias[orderStyle],'quotes','cta']:orders[v % 3]).filter(k=>(!portfolio||!['logos','pricing','products'].includes(k))&&(!(b2b||b2c)||!['logos','pricing'].includes(k))&&(!(b2b||lead)||k!=='products')&&(!lead||!['logos','pricing','quotes'].includes(k))&&(!(studio||showcase)||k!=='cta'));
      if((b2b||b2bPlan)&&c.siteServicePricing==='show'&&String(c.siteServicePriceLabel||'').trim()){
        const block=`<section class="wrap sd-service-price"><div class="card"><h2>Service pricing</h2><p><strong>${esc(String(c.siteServicePriceLabel).slice(0,100))}</strong></p>${c.siteServicePriceNote?`<p>${esc(String(c.siteServicePriceNote).slice(0,320))}</p>`:''}</div></section>`;
        const after=order.includes('features')?'features':'hero';parts[after]=(parts[after]||'')+block;
      }
      return order.map((k) => parts[k]).join('\n');
    })() + footer;
  }
  const PAGES = [['index.html', 'Home page', 'index'], ['about.html', 'About us page', 'about'], ['contact.html', 'Contact us page', 'contact']];
  function singleLanding(c){
    const home=landingHtml(c,'index'), custom=customSitePages(c), locals=legalTargets(c).filter(p=>!p.url);
    const email=typeof c.email==='string'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)&&c.email!=='hello@example.com'?c.email:'';
    const contact=`<section class="wrap" id="contact"><h2>Contact</h2>${email?`<a class="btn" href="mailto:${esc(email)}">Send an email</a>`:'<p>Add your actual contact email in the website editor.</p>'}</section>`;
    const extra=custom.map(p=>`<section class="wrap site-custom-page" id="single-${p.slug}"><h2>${esc(p.title)}</h2>${p.content.split(/\n\s*\n/).map(v=>`<p>${esc(v)}</p>`).join('')}</section>`).join('');
    const policies=locals.map(({page})=>{
      const inner=landingHtml(c,page).match(/<main class="wrap">([\s\S]*?)<\/main>/)?.[1]||'';
      return `<section class="wrap" id="single-${page}">${inner}</section>`;
    }).join('');
    const links={'index.html':'#top','about.html':home.includes('id="about"')?'#about':'#top','contact.html':'#contact'};
    for(const p of custom)links[p.file]='#single-'+p.slug;
    for(const p of locals)links[p.file]='#single-'+p.page;
    return home.replace(/<footer class="site-footer(?: [^"]+)?"[^>]*>/i,m=>contact+extra+policies+m).replace(/href="(index\.html#[a-z0-9-]+|[a-z0-9-]+\.html)"/gi,(m,f)=>f.startsWith('index.html#')?'href="'+f.slice(10)+'"':Object.hasOwn(links,f)?'href="'+links[f]+'"':m);
  }
  function sitePages(c) { if(c.category==='landing'&&c.sitePageScope==='single')return [{file:'index.html',label:'Landing page',html:singleLanding(c)}];return [...(commerceOn(c)?[...PAGES,['cart.html','Cart','cart'],['checkout.html','Checkout','checkout']]:PAGES),...(S.portfolioRole?.(c)?[['work.html',S.portfolioRole(c).page,'work']]:[]),...legalTargets(c).filter(v=>!v.url).map(v=>[v.file,v.title,v.page]),...(S.siteShopProducts?.(c)||[]).map(v=>[v.file,v.title,v.page]),...(S.siteShopPolicies?.(c)||[]).map(v=>[v.file,v.title,v.page]),...customSitePages(c).map(p=>[p.file,p.title,'custom:'+p.slug])].map(([file,label,page])=>({file,label,html:landingHtml(c,page)})); }
  // Script injected into the in-app preview only (never into downloaded files):
  // page links switch preview tabs; in edit mode text becomes editable and photos replaceable.
  function previewScript(edit, ownCover=false) {
    const ownUpload=ownCover?`
var heroSlot=document.querySelector('header.hero .hero-media');
if(heroSlot&&!heroSlot.querySelector('img')){
 var heroStyle=document.createElement('style');heroStyle.id='sd-own-cover-css';heroStyle.textContent='.hero-media{position:relative}#sd-own-cover{position:absolute;inset:0;display:grid;place-items:center;overflow:hidden;z-index:1}#sd-own-cover span{pointer-events:none;transform:translateY(32px);padding:8px 13px;border-radius:999px;background:#fff;color:#152431;font:700 13px/1.3 system-ui;box-shadow:0 1px 8px #0003}#sd-own-cover input{position:absolute;inset:0;inline-size:100%;block-size:100%;opacity:0;cursor:pointer}#sd-own-cover:focus-within{outline:3px solid #2867b2;outline-offset:-5px}';
 document.head.append(heroStyle);
 var label=document.createElement('label');label.id='sd-own-cover';
 var text=document.createElement('span');text.textContent=heroSlot.querySelector('.cover-sample')?'Replace sample image':'Upload your own image';
 var input=document.createElement('input');input.type='file';input.accept='image/png,image/jpeg,image/webp';
 input.addEventListener('change',function(){var file=input.files[0];if(file)send('ownCoverFile',{file:file});input.value='';});
 label.append(text,input);heroSlot.append(label);
}
`:'';

    return `<script id="sd-preview">(function(){var EDIT=${edit ? 'true' : 'false'};function send(t,d){d=d||{};d.sd=1;d.type=t;parent.postMessage(d,'*')}
${ownUpload}
document.addEventListener('click',function(e){var a=e.target.closest('a');if(a){var h=a.getAttribute('href')||'',m=h.match(/^(?:\\.\\/)?([a-z0-9][a-z0-9_-]{0,127}\\.html)(?:\\?cart=[^#]*)?(#.*)?$/);if(m){e.preventDefault();if(!EDIT)send('nav',{page:m[1],hash:m[2]||''});return}if(EDIT||!/^#/.test(h))e.preventDefault()}if(EDIT){var im=e.target.closest('img,.art');if(im){e.preventDefault();send('photo',{idx:Array.prototype.indexOf.call(document.querySelectorAll('img,.art'),im)})}}},true);
document.addEventListener('submit',function(e){e.preventDefault()});
if(document.body.dataset.previewAnchor){var anchor=document.getElementById(document.body.dataset.previewAnchor);if(anchor)anchor.scrollIntoView();}
if(/^#[a-zA-Z][\\w-]*$/.test(location.hash)&&!location.hash.startsWith('#cart-')){var t=document.getElementById(location.hash.slice(1));if(t)t.scrollIntoView()}
if(!EDIT)return;var st=document.createElement('style');st.id='sd-edit-style';st.textContent='[contenteditable]{outline:1px dashed rgba(37,99,235,.45);outline-offset:3px;cursor:text}[contenteditable]:focus{outline:2px solid #2563eb}img,.art{cursor:pointer;outline:2px dashed rgba(37,99,235,.6);outline-offset:-2px}';document.head.appendChild(st);
document.querySelectorAll('h1,h2,h3,p,li,blockquote,cite,summary,.eyebrow,.brand,a.btn,nav ul a,.logos span,.stats b,.stats span,.amt,.hours b,.hours span,.pprice,.old').forEach(function(el){el.setAttribute('contenteditable','true')});
var timer;function save(){var d=document.documentElement.cloneNode(true);var body=d.querySelector('body');if(body){body.removeAttribute('data-cart-fragment');body.removeAttribute('data-preview-anchor');}d.querySelectorAll('[contenteditable]').forEach(function(x){x.removeAttribute('contenteditable')});['#sd-preview','#sd-edit-style','#sd-private-fit'${ownCover?" ,'#sd-own-cover','#sd-own-cover-css'":''}].forEach(function(s){var x=d.querySelector(s);if(x)x.remove()});send('html',{html:'<!doctype html>\\n'+d.outerHTML})}
document.addEventListener('input',function(){clearTimeout(timer);timer=setTimeout(save,350)});
window.addEventListener('message',function(e){if(!e.data||!e.data.sdPhoto)return;var el=document.querySelectorAll('img,.art')[e.data.idx];if(!el)return;if(el.tagName!=='IMG'){var i=document.createElement('img');el.replaceWith(i);el=i}el.src=e.data.src;el.style.width='100%';el.style.height='100%';el.style.objectFit='cover';save()});})();<\/script>`;
  }
  const PREVIEW_FIT="<style id=\"sd-private-fit\">\nhtml{scroll-padding-top:76px}\n.site-nav>.wrap,.site-footer .wrap{min-width:0}\n@media(max-width:780px){\n  html{-webkit-text-size-adjust:100%;text-size-adjust:100%}\n  .wrap{width:calc(100% - 32px);max-width:calc(100% - 32px)}\n  .site-nav>.wrap{grid-template-columns:minmax(0,1fr) auto;gap:3px 8px;padding-inline:0}\n  .site-nav .brand span{white-space:nowrap}\n  .site-nav ul.site-menu,.site-drawer ul{min-width:0;gap:0 10px;padding-inline:0;font-size:clamp(.75rem,3.2vw,.88rem);line-height:1.25}\n  .site-nav .site-menu a,.site-drawer li a{display:flex;align-items:center;min-height:40px;font-size:inherit;max-width:100%;overflow-wrap:anywhere}\n  .site-nav li,.site-footer-nav a{min-width:0;max-width:100%;overflow-wrap:anywhere}\n  .site-footer .wrap,.site-footer-main,.site-footer-nav{min-width:0;max-width:100%}\n  .site-footer-nav a{line-height:1.35}\n}\n</style>";
  function fullSitePreview(files,start,cart='',size='',anchor='',showTools=true){
    const pages=Object.fromEntries(files.filter(f=>/^[a-z0-9][a-z0-9_-]{0,127}\.html$/.test(f.name)).map(f=>[f.name,f.content]));
    const payload=JSON.stringify({pages,start,cart,size,anchor,script:previewScript(false),fitStyle:PREVIEW_FIT}).replace(/</g,'\\u003c');
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Website preview</title><style>
    *,*::before,*::after{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;min-width:0}body{display:grid;grid-template-rows:auto minmax(0,1fr);background:#eef0f3;font:14px system-ui;color:#17202a;overflow:hidden}
    header{min-width:0;display:flex;gap:6px 10px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:6px 12px;background:#f6f8fa;border-bottom:1px solid #dbe0e6}header label{display:flex;gap:6px;align-items:center}select{font:inherit;min-height:30px;max-width:100%}.viewport{display:flex;justify-content:center;min-width:0;min-height:0;overflow:hidden}iframe{display:block;border:0;width:100%;max-width:100%;min-width:0;height:100%;background:#fff}iframe.mobile{width:390px}iframe.desktop{max-width:1440px}
    body.preview-controls-hidden{grid-template-rows:minmax(0,1fr)}body.preview-controls-hidden>header{display:none}
    </style></head><body${showTools?'':' class="preview-controls-hidden"'}><header><strong>Preview size</strong><label>View <select id="size"><option value="">Auto · fit screen</option><option value="mobile">Phone · up to 390px</option><option value="desktop">Desktop · up to 1440px</option></select></label></header><div class="viewport"><iframe id="page" title="Website page" sandbox="allow-scripts"></iframe></div><script>(function(d){
      var f=document.getElementById('page'),state=/^#cart-[0-9.,-]{0,190}$/.test(d.cart)?d.cart:'';
      var has=function(name){return Object.prototype.hasOwnProperty.call(d.pages,name)};
      function show(name,hash){
        if(!has(name))return;
        var anchor=/^#[a-zA-Z][\\w-]*$/.test(hash)&&!hash.startsWith('#cart-')?hash.slice(1):'';
        f.srcdoc=d.pages[name].replace(/<\\/head>/i,function(){return d.fitStyle+'</head>'}).replace(/<body(?=[\\s>])/i,'<body data-cart-fragment="'+state+'" data-preview-anchor="'+anchor+'"').replace(/<\\/body>/i,function(){return d.script+'</body>'});
      }
      window.addEventListener('message',function(e){var m=e.data;if(e.source!==f.contentWindow||!m||m.sd!==1||!['nav','cartHash'].includes(m.type))return;if(typeof m.hash==='string'&&/^#cart-[0-9.,-]{0,190}$/.test(m.hash))state=m.hash;if(m.type==='nav')show(m.page,typeof m.hash==='string'?m.hash:'');});
      document.getElementById('size').addEventListener('change',function(e){f.className=e.target.value;});
      var size=document.getElementById('size');if(['mobile','desktop'].includes(d.size)){size.value=d.size;f.className=d.size;}
      show(has(d.start)?d.start:(has('index.html')?'index.html':Object.keys(d.pages)[0]),d.anchor||'');
    })(${payload});<\/script></body></html>`;
  }
  S.sitePreviewFitStyle=PREVIEW_FIT;
  S.fullSitePreview=fullSitePreview;
  S.siteSocialPlatforms=socialPlatforms;
  S.customSitePages=customSitePages;
  S.customPageSlug=customPageSlug;
  S.siteLayoutFamilies=LAYOUT_FAMILIES;
  S.siteLayoutFamily=siteLayoutFamily;
  S.sitePages = sitePages;
  S.productDestination = productDestination;
  S.checkoutProducts = checkoutProducts;
  S.previewScript = previewScript;
  S.landingHtml = landingHtml;
})(typeof window !== 'undefined' ? window : globalThis);
