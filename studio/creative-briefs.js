(function(root){
 const S=root.Studio;
 const content=x=>String(x||'').replace(/[\s\u0000-\u001f]+/g,' ').trim().slice(0,190);
 const themes={
  'editorial':'Premium editorial art direction: a single clear focal point, directional natural light and precise composition.',
  'cinematic':'Cinematic editorial photography: layered lighting, natural depth, intentional contrast and a credible, uncluttered set.',
  'sculptural':'Structured 3D composition: use purposeful geometric forms, tactile matte materials, physically plausible lighting and controlled reflections. Add soft contact shadows, believable material texture, and clear foreground separation. Keep one hero object and preserve uncluttered crop-safe space, not a floating stock collage.',
  'minimal':'Minimal graphic composition: understated form, a quiet surface, warm neutral light and generous negative space.'
 };
 const DIRECTIONS={
  'quiet-portfolio':{label:'Quiet portfolio',detail:'Projects and skills first. Calm paper, compact navigation, and a simple contact link.',brief:'Quiet student or personal portfolio: neutral paper, crisp editorial type, and breathing room for a real portrait or one abstract study-related object. Avoid retail cues, invented accomplishments and likenesses.'},
  'warm-editorial':{label:'Warm editorial',order:'portfolio-first',detail:'Lead with work and services. Warm editorial spacing and an optional portrait.',brief:'Warm freelancer editorial: muted amber in the light, natural materials, a believable workspace detail, room for a short caption and a tidy case-study crop. A real supplied portrait is optional; never invent one.'},
  'studio-editorial':{label:'Studio editorial',order:'portfolio-first',detail:'Services lead in an aligned three-card rail, with one primary inquiry action.',brief:'Studio editorial for an agency or B2B service: restrained monochrome surfaces with one deliberate accent, practical details relevant to the service, and clear left or lower text-safe space. No fabricated clients, buildings or team portraits.'},
  'product-showcase':{label:'Product showcase',order:'offer-first',detail:'Lead with supplied products, consistent media, and a clear order or inquiry action.',brief:'Product-first photography with equal scale across crops, generous breathing room and a clean ivory or neutral set. Use an accent only where it supports the niche. Use a supplied real product photo for accuracy; otherwise label the concept as conceptual. No invented prices or badges.'},
  'soft-clay':{label:'Soft clay',detail:'Softer corners and tactile surface treatment in your current palette.',brief:'Soft clay editorial: matte tactile materials, restrained rounded forms, pale tonal depth and gentle shadows. Keep separation and readable contrast rather than glossy decorative noise.'}
 };
 function designDirections(c={}){
  const relevant=c.category==='portfolio'?(c.sitePortfolio==='personal'?'quiet-portfolio':c.sitePortfolio==='freelance'?'warm-editorial':null):c.category==='business'?(c.siteMarket==='b2b'?'studio-editorial':c.siteMarket==='b2c'?'product-showcase':null):null;
  return [relevant,'soft-clay'].filter(Boolean).map(id=>({id,...DIRECTIONS[id]}));
 }
 function designDirection(c){return designDirections(c).find(d=>d.id===c.siteDesignDirection)||null;}
 const CARD_FINISHES={
  solid:{label:'Solid editorial',brief:'Finish: flat editorial paper and crisp edges, with no gloss.'},
  clay:{label:'Soft clay',brief:'Finish: tactile matte clay, gently rounded surfaces and soft contact shadows.'},
  gloss:{label:'Glossy gradient',brief:'Finish: controlled glossy highlights and a gentle gradient using the stated palette; keep legibility and avoid visual clutter.'},
  'liquid-glass':{label:'Liquid Glass',brief:'Use translucent luminous materials, subtle reflected highlights and clear contrast. Keep body text on a calm pale or dark-enough surface, away from the brightest highlights.'},
  glass:{label:'Pastel glass',brief:'Use softly frosted layers, distinct pastel tiles and controlled sheen. Keep labels on an opaque readable layer.'},
  'soft-depth':{label:'Soft depth · neumorphic',brief:'Use tonal depth and soft light, with real contrast for controls.'},
  sculpted:{label:'Sculpted 3D',brief:'Use a softly sculpted surface and a controlled highlight; avoid noisy decoration.'},
  pinned:{label:'Pinned accent',brief:'Finish: one restrained pin-like accent on an aligned editorial card; no tilting or visual clutter.'}
 };
 function siteCardFinish(c={}){return Object.hasOwn(CARD_FINISHES,c.siteCardFinish)?c.siteCardFinish:'';}
 const palette=c=>{
  const themes={'pearl-prism':['#3a4f94','#9275c0','#fbf8f4'],'glacier-lilac':['#2c5887','#8055a9','#f5f8ff'],'citrus-paper':['#df701e','#a65b29','#fbf7ef'],'colour-cut':['#b72720','#ffb92b','#211818'],'amber-emerald':['#14564a','#d49750','#232a24'],'acid-block':['#d8ed4b','#2a50ae','#18201f'],'night-violet':['#c9b0fb','#e6a977','#111119'],'lavender-mist':['#4d4073','#6b5991','#35294c'],'warm-peach':['#663c35','#9c503d','#432824'],'sea-sun':['#0e6457','#e8bd46','#143b36'],'ink-cream':['#4b3228','#9b4f36','#352822'],'cool-slate':['#214667','#42718b','#192f48']};
  const effective=Object.hasOwn(themes,c.siteTheme)?themes[c.siteTheme]:null,p=S.palette(c);
  return (effective||[p.p,p.a,p.d]).join(', ');
 };
 const NICHE_NOTES={
  'real-estate':'Real-estate concept: use generic architectural massing or a small neutral architectural model in authentic materials. Do not suggest a real listing or location, add addresses, use property photography as proof, or add developer logos.',
  ecommerce:'E-commerce concept: isolate one object or supplied product against a clean neutral sweep. No unapproved logos, fake prices or features; never present an imagined item as an actual product.',
  services:'Professional services concept: use an industry-relevant detail or a restrained composition of tools, without claiming to depict a team, office or client.',
  creative:'Creative portfolio concept: use a simple, original arrangement of materials and let the supplied work remain the focus. Never imitate unprovided artwork or add signatures.'
 };
 const STARTER_BRIEFS={
  'pearl-glass-studio':'Pearl-light studio: compose original sculptural glass forms with one blue-to-lilac reflection and plenty of clear room for separate text. No device or app branding, interface text, or brand imitation.',
  'citrus-editorial-collection':'Citrus editorial collection: use warm paper, a single naturally lit citrus-colored accent and a calm cream sweep. If the actual product is absent use an original unbranded conceptual still life, not an invented product listing.',
  'harbour-model':'Subject-to-3D direction: use the supplied subject or reference photo to create a photoreal miniature. Preserve its silhouette, proportions, colours and real materials. Choose a three-quarter view, realistic contact shadows and a clean crop-safe background. For a building or city, show only verified features as factual and present unseen details as artistic interpretation. Do not reuse any reference location as the default, or render labels or buttons into the artwork.',
  'colour-cut':'Original poster-collage art: vermilion, marigold and cream, cropped photo windows, overlapping figure and paper texture. Keep headline, navigation and controls separate and avoid hiding or substituting the supplied portrait.',

  'courtyard-bento':'Real estate advisory direction: warm courtyard architecture or an original physical massing model, not evidence of an actual listing.',
  'amber-bento-studio':'Material-led studio visual: amber and emerald glass forms over a neutral surface, with room left for editable layout and labels.',
  'ink-block-portfolio':'Graphic editorial direction: bold ink blocks, open area for live type, clear borders and a single punchy accent. Do not render words or interface screenshots.',
  'night-creative':'Charcoal editorial portfolio, violet and copper rim light, replaceable portrait, and a dark open area for live text.',
  'textile-studio':'Linen and indigo woven textures, soft daylight and believable fiber detail. Do not imply that a fictional swatch is actual inventory.',
  'amber-freelancer':'Warm portrait editorial: cream paper, restrained amber accent and crop-safe portrait framing. Do not depict a real person without their supplied photo.',
  'pastel-glass-shop':'Tactile pastel product visual: pearl backdrop, softly sculpted forms, separate aqua-lilac glass highlights and one clear focal point.',
  freelancer:'Editorial freelancer cover: use a warm, restrained surface beside an uploaded portrait or representative work. Keep calm crop space and avoid inventing a person or client.',
  'real-estate':'Architecture as a visual concept: neutral massing and materials only. No visual or caption should claim a real property, address, agency or listing.',
  restaurant:'Editorial food photography: one plate on a believable tabletop, natural warm directional light and recognizable textures. Avoid brand marks and do not invent a dish offered by the business.',
  skincare:'Skincare still life: gentle side light, unbranded containers, clean accurate highlights and ample negative space. Use a real supplied product for accuracy and avoid medical claims.',
  furniture:'Furniture editorial: show one piece at a consistent scale against ivory or muted neutrals; use believable material grain, proportions and contact shadows. Do not invent an in-stock item.'
 };
 function brief(c={},purpose='creative',treatment='editorial',slot={}){
  const brand=content(c.brand)||'the supplied brand',name=content(slot.name||c.headline)||'the subject',market=c.siteMarket,platform=c.socialPlatform,portfolio=c.sitePortfolio;
  const line=themes[treatment]||themes.editorial;
  const byPurpose={
   hero:c.category==='portfolio'?(portfolio==='gallery'?'Portfolio hero for a photographer or artist. Present one work as the hero and keep the composition suitable for a gallery. Do not invent, replace or imitate the artist’s actual work.':portfolio==='showcase'?'Image-led portfolio hero. Use an exhibition-style product display and let the object take priority over styling.':'Professional or student portfolio hero. Create a subtle editorial setting, not a fictional headshot. Upload a real portrait separately if a likeness is required.')
    :market==='b2b'?'Website hero for a business service. Use visual cues relevant to the service, not an invented office, staff or client. Focus on clarity and trust.':'Website hero for a business or storefront. Feature a single credible subject with clean depth; do not imply this is a real product photo unless the user has supplied it.',
   about:'About-page visual. Create a wide brand atmosphere or a work-related detail, without fabricating a team, premises or credentials.',
   product:'Product visual. Compose a single focal object with clean edges, true materials and realistic proportions. If the actual product is not supplied, this is a conceptual image rather than an accurate photo; upload the real product for publishing.',
   social:(platform==='linkedin'?'Visual for a LinkedIn document carousel or professional post. Prefer a scroll-stopping cover, clear hierarchy and room for short live copy.':platform==='instagram'?'Visual for an Instagram post, story or carousel. Keep focal detail inside centre safe area for crops and allow editable headline space.':platform==='facebook'?'Visual for a Facebook post. Design for fast recognition with a simple subject and safe margins.':'Social kit artwork, intended as an editable background across feed, story and carousel formats.')+' Generate one background, not a complete flattened bundle.',
   work:'Portfolio work sample. Make a contextual display or a conceptual sample, not proof of commissioned work. Use supplied assets when available, never invent a real client, portfolio achievement or likeness.',
   logo:'Optional raster artwork layer beside a vector logo, not the vector mark. Create one original simple accent or symbol. Do not include text or recreate a trademark. Keep the native lettering and shape layers separate.',
   creative:'Artwork for a digital product. Make one commercially presentable visual with a distinctive subject, tidy negative space and no invented claims.'
  };
  return [byPurpose[purpose]||byPurpose.creative,['hero','work','about'].includes(purpose)?S.portfolioRole?.(c)?.brief:'','Brand or owner: '+brand+'. Subject: '+name+'.',line,purpose==='hero'&&Object.hasOwn(STARTER_BRIEFS,c.siteStarter)?STARTER_BRIEFS[c.siteStarter]:purpose==='hero'&&Object.hasOwn(NICHE_NOTES,c.siteVisualNiche)?NICHE_NOTES[c.siteVisualNiche]:'',['hero','about','product','work'].includes(purpose)?designDirection(c)?.brief:'',['hero','about','product','work'].includes(purpose)?CARD_FINISHES[siteCardFinish(c)]?.brief:'','Use these brand colours as accents: '+palette(c)+'.',purpose==='hero'?'Create one wide landscape image, preferably 16:9, with a crop-safe focal point. Reserve a quiet left or lower area for separate editable headlines and buttons. Do not render any text.':'Keep the subject away from the outer 10% so it can be cropped and adapted.', 'No watermarks, native type, invented endorsements or logos. Keep all UI text and vector elements separate.',content(slot.description||c.customVisualInstruction)].filter(Boolean).join(' ');
 }
 S.siteCardFinish=siteCardFinish;
 S.SITE_CARD_FINISHES=CARD_FINISHES;
 S.siteDesignDirections=designDirections;
 S.siteDesignDirection=designDirection;
 S.EDITORIAL_IMAGE_TREATMENTS=themes;
 S.editorialImageBrief=brief;
})(typeof window==='undefined'?globalThis:window);
