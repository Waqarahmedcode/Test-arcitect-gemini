(function(root){
  'use strict';
  const S=root.Studio;
  const sourceList=S.websiteStarters,sourcePick=S.siteStarter,sourceConfig=S.websiteStarterConfig,sourceCover=S.siteStarterCover;
  const originalBrief=S.editorialImageBrief;
  const plans=[
    {
      id:'builders-development',source:'real-estate',coverSource:'real-estate',type:'business',art:'estate',
      title:'Builders & Development',label:'Real estate · residential development',description:'A residential developer site with projects, plans and specifications, and a buyer enquiry path.',
      theme:'ink-cream',family:'editorial',finish:'solid',button:'raised-outline',variant:0,
      brand:'Your development company',headline:'A clearer view of your next home.',intro:'Introduce your residential developments and explain how buyers can request verified plans, specifications and updates.',
      eyebrow:'Residential development',heading:'What buyers can review',nav:'Projects',
      entries:[['Residential projects','Show developments you have permission to feature. Clearly label concepts, active projects and completed work.'],['Floor plans','Provide approved layouts and explain how buyers can request current plan files.'],['Materials and specifications','Share confirmed materials, finishes and scope. Distinguish optional items from standard inclusions.']],
      pages:[['development-projects','Projects','This starter does not include project listings. Add only authorised project names, locations, and photos or clearly labeled architectural renderings. Confirm the current project stage before showing it.'],['plans-and-specifications','Plans and specifications','Add verified floor plans, measurements, inclusion lists and finish schedules. Label the version and date. Remove this draft text before publishing.'],['buyer-enquiries','Buyer enquiries','Explain how to request current project information or arrange a conversation. Add a verified contact method and only promise response times or viewings you can offer.']],
      order:['hero','b2b-links','features','about','faq','quotes','cta'],
      linkTitle:'Plan your next step',linkNote:'Review project information, check plans and specifications, then ask about the details that matter to you.',
      prompt:'Original concept study for a residential development company: clean miniature architectural model, neutral building materials and readable daylight. Label conceptual previews as illustrations. Do not imply an actual project, location, landmarks, price, availability, delivery date, awards or endorsements.'
    },
    {
      id:'corporate-services',source:'amber-bento-studio',coverSource:'amber-bento-studio',type:'business',art:'tiles',
      title:'Corporate Services',label:'B2B · capability and process',description:'An editorial capability overview, service areas and a practical procurement path.',
      theme:'ink-cream',family:'editorial',finish:'solid',button:'quiet',variant:0,
      brand:'Your consulting practice',headline:'Clarity for complex work.',intro:'Introduce your advisory scope, the teams you work with and how a first conversation can help.',
      eyebrow:'Capabilities',heading:'Where we can help',nav:'Capabilities',
      entries:[['Advisory','Explain the questions your team is equipped to answer.'],['Delivery support','Describe the workstreams you actually support and how you measure progress.'],['Operations','List the processes or teams you can help improve.']],
      pages:[['service-scope','Service scope','Describe your services, who they are for and what an engagement includes. Note exclusions and any expertise that needs a specialist partner.'],['working-together','Working together','Outline how an inquiry is reviewed, what information the client should prepare and how the next step is agreed.']],
      order:['hero','features','about','b2b-links','faq','quotes','cta'],
      linkTitle:'From scope to next steps',linkNote:'Use these pages to explain what clients can expect before they contact you.',
      prompt:'Editorial consultancy visual: one unbranded material study or abstract architectural arrangement, neutral paper and precise natural light. Do not depict or imply actual premises, clients, awards or staff.'
    },{
      id:'creative-agency',source:'amber-bento-studio',coverSource:'worktable',type:'business',art:'folio',
      title:'Creative Agency',label:'B2B · studio and collaboration',description:'A Bento studio with sections for selected work, project process, and an inquiry.',
      theme:'amber-emerald',family:'bento',finish:'soft-depth',button:'raised-outline',variant:0,
      brand:'Your creative agency',headline:'A clear direction for good work.',intro:'Describe your creative services and how you collaborate. Add genuine examples instead of fabricated work or ratings.',
      eyebrow:'Studio services',heading:'What we can make together',nav:'Services',
      entries:[['Strategy','Describe the discovery and planning you offer.'],['Identity and content','List the deliverables and formats you actually provide.'],['Digital experiences','Explain how you support a web or content project.']],
      pages:[['selected-work','Selected work','Add projects you have permission to show. For each one, explain the brief, your contribution and which outcomes can be verified.'],['project-process','Project process','Explain your discovery, design and revision stages. State how a prospective client can share a brief.']],
      order:['hero','b2b-links','features','about','faq','quotes','cta'],
      linkTitle:'Work and process',linkNote:'Show real work, then make the next conversation easy.',
      prompt:'Independent creative agency visual: luminous off-white or warm-amber studio materials and an unbranded work surface. Use real assets only for client work; do not make up case studies, logos, people or results.'
    },{
      id:'property-advisory',source:'courtyard-bento',coverSource:'courtyard-bento',type:'business',art:'estate',
      title:'Property Advisory',label:'B2B · real estate inquiry',description:'A wide architectural study, owner and buyer pathways, and a consultation rather than a fabricated catalog.',
      theme:'cool-slate',family:'bento',finish:'solid',button:'quiet',variant:1,
      brand:'Your property advisory',headline:'A clearer view of your next move.',intro:'Explain the markets you actually serve and what clients can expect from an initial property consultation.',
      eyebrow:'Real estate advisory',heading:'Support for buyers and owners',nav:'Advisory',
      entries:[['For buyers','Describe how you help compare needs, constraints and opportunities.'],['For owners','Explain how you help owners organize materials before their next decision.'],['Area guidance','List only the places you know and currently serve.']],
      pages:[['buyer-guide','Buyer guide','Add your actual buyer process, what to prepare and the areas in which you can advise. Avoid property promises or invented availability.'],['owner-services','Owner services','Explain the support you actually provide owners and the information you need before you can advise.']],
      order:['hero','features','faq','b2b-links','about','quotes','cta'],
      linkTitle:'Choose the right starting point',linkNote:'Use each page to explain the next step without inventing properties or prices.',
      prompt:'Original architectural massing in highly readable soft daylight. Use neutral modelling materials, crisp proportions, and no text. A design study only, not a real address, property listing or claim about location or availability.'
    },{
      id:'consultation-landing',source:'pastel-glass-shop',coverSource:'pastel-glass-shop',type:'landing',art:'tiles',
      title:'Consultation Landing',label:'B2B · lead generation',description:'A concise inquiry landing page with one next action, a real fit guide and clear preparation steps.',
      theme:'pearl-prism',family:'editorial',finish:'solid',button:'liquid-glass',variant:0,
      brand:'Your consultation service',headline:'Start with the right conversation.',intro:'State who this service helps, the question you address, and how someone can contact you.',
      eyebrow:'Before an inquiry',heading:'How an inquiry works',nav:'How it works',
      entries:[['Tell us what you need','Describe what information a prospective client should include.'],['Check fit','Explain who the service is for and what it does not cover.'],['Agree a next step','Only describe the follow-up you can actually provide.']],
      pages:[['service-fit','Who it is for','Explain the use cases and scope of your service. Include any requirements or exclusions that help people decide whether to make an inquiry.'],['prepare-an-inquiry','Prepare an inquiry','List the brief, contact details and any files a visitor may need. Do not ask people to share passwords, confidential records or other unnecessary sensitive information.']],
      order:['hero','features','b2b-links','faq','quotes','cta'],
      linkTitle:'Make the first message useful',linkNote:'Let visitors check the fit and know what to prepare.',
      prompt:'Lead-generation visual: one elegant original glass or paper object, soft studio light and generous text-safe space. No fake dashboard, contact form, endorsements, logos or numeric promises.'
    }
  ];
  const byId=id=>plans.find(p=>p.id===id);
  function forProject(c){const p=byId(c?.siteStarter);return p&&c.category===p.type&&(p.type==='landing'?c.siteKitNiche==='lead':c.siteMarket==='b2b')?p:null;}
  function config(id){
    const p=byId(id);if(!p)return sourceConfig(id);
    return {
      category:p.type,siteStarter:id,siteVisualSample:id,siteMarket:'b2b',...(p.type==='landing'?{siteKitNiche:'lead'}:{}),
      brand:p.brand,headline:p.headline,description:p.intro,audience:p.eyebrow,email:'',cta:p.type==='landing'?'Start an inquiry':'Send an inquiry',
      siteTheme:p.theme,siteLayoutFamily:p.family,siteCardFinish:p.finish,siteButtonLook:p.button,style:'Editorial',variant:p.variant,
      siteDesignDirection:p.type==='business'?'studio-editorial':'',siteVisualNiche:['property-advisory','builders-development'].includes(p.id)?'real-estate':'services',
      siteAboutMode:'none',siteLegalDrafts:'hide',siteCommerce:'',siteOrderStyle:'',
      entries:p.entries.map(([title,detail])=>({title,detail})),
      siteCustomPages:p.pages.map(([slug,title,content])=>({slug,title,content})),
      siteFaqs:p.id==='property-advisory'?[{q:'What should I prepare for an initial conversation?',a:'Explain the location, timeline and property needs you are comfortable sharing. Update these instructions to match your actual consultation process.'}]:p.type==='landing'?[{q:'What should my inquiry include?',a:'Share a short description of the question or project, your preferred way to hear back, and the timeframe you have in mind.'}]:[]
    };
  }
  S.b2bStarterPresentation=forProject;
  S.websiteStarters=()=>[...plans.map(({id,title,label,type,art,description})=>({id,title,label,type,art,description})),...sourceList()];
  S.siteStarter=id=>byId(id)||sourcePick(id);
  S.websiteStarterConfig=config;
  S.siteStarterCover=c=>{
    const p=forProject(c);if(!p||c.siteVisualSample!==p.id)return sourceCover(c);
    return sourceCover({...c,siteStarter:p.coverSource,siteVisualSample:p.coverSource});
  };
  S.editorialImageBrief=(c,purpose,style,slot)=>{
    const brief=originalBrief(c,purpose,style,slot),plan=forProject(c);
    return plan&&(purpose==='hero'||purpose==='about')?brief+' '+plan.prompt:brief;
  };
})(typeof window==='undefined'?globalThis:window);
