(function(root){
  'use strict';
  const S=root.Studio;
  const list=S.websiteStarters,lookup=S.siteStarter,config=S.websiteStarterConfig;
  const page=(slug,title,content)=>({slug,title,content});
  const additions=[
    {id:'folio-magazine',source:'portfolio-designer',type:'portfolio',art:'folio',title:'Magazine Portfolio',
     label:'Portfolio · Vintage editorial',description:'An editorial portrait cover, large serif typography and an issue-like sequence of project stories.',
     patch:{siteTheme:'ink-cream',siteLayoutFamily:'editorial',fontPair:0,variant:1,siteNavMode:'hamburger',siteButtonLook:'quiet',siteCardFinish:'solid',siteHeroGrid:'grid',sitePortraitLabel:'Portfolio',
       brand:'Your name',headline:'An independent creative practice.',description:'Introduce your field, your perspective, and the work you want readers to see first.',audience:'Selected work · Editorial portfolio',
       entries:[['The cover story','Name your featured project, your role and the most useful thing it demonstrates.'],['From the archive','Add two or three projects that show a different side of your work.'],['Available for','Say what assignments or collaborations you welcome.']].map(([title,detail])=>({title,detail})),
       siteCustomPages:[page('editorial-notes','Studio notes','Introduce how your work is made.\n\nDescribe your process, materials and collaborators where relevant.')]}},
    {id:'folio-service-bento',source:'portfolio-designer',type:'portfolio',art:'tiles',title:'Service Studio Portfolio',
     label:'Portfolio · Bento services',description:'Lead with one case study and distinguish your service cards from project examples, with no checkout.',
     patch:{siteTheme:'amber-emerald',siteLayoutFamily:'bento',fontPair:3,variant:0,siteNavMode:'hamburger',siteButtonLook:'gloss',siteCardFinish:'soft-depth',siteVisualSample:'worktable',
       brand:'Your studio name',headline:'Independent design, useful results.',description:'Describe whom you help and what you can deliver.',audience:'Freelancer and studio services',
       entries:[['Featured case study','Describe the problem, your contribution and the actual outcome.'],['Service one','Describe what this service includes and where its scope ends.'],['Service two','Explain who this service is for and what a client should provide.'],['How we work','Set expectations for review, handover and communication.']].map(([title,detail])=>({title,detail})),
       siteCustomPages:[page('services','Services','Replace this guide with your real services.\n\nFor each, describe deliverables, client inputs and timeline.\n\nLeave pricing blank unless you want to state it.')]}},
    {id:'folio-photo-journal',source:'portfolio-photographer',type:'portfolio',art:'folio',title:'Photo Journal Portfolio',
     label:'Portfolio · Full-width image journal',description:'Lead with a wide uncropped photograph and group the work by series, not services.',
     patch:{siteTheme:'cool-slate',fontPair:8,variant:1,siteNavMode:'hamburger',siteButtonLook:'quiet',siteCardFinish:'solid',siteHeroFrame:'full',sitePortraitGrid:'uncropped',siteVisualSample:'gallery',
       brand:'Your name',headline:'Stories in photographs.',description:'Introduce the subjects, places or themes that run through your work.',audience:'Photography · Selected series',
       entries:[['First series','Add your photographs and explain the point of view or assignment.'],['Second series','Add another group with its own caption and credits.'],['Prints or commissions','State only what is available and how people can contact you.']].map(([title,detail])=>({title,detail})),
       siteCustomPages:[page('journal','Journal','Add a short piece about a series.\n\nUse actual dates, location and collaborator credits where appropriate.')]}},
    {id:'folio-academic',source:'portfolio-student',type:'portfolio',art:'folio',title:'Research and Study Portfolio',
     label:'Portfolio · Academic projects',description:'A clean student or early-career portfolio with evidence, education and an editable CV page.',
     patch:{siteTheme:'glacier-lilac',siteLayoutFamily:'editorial',fontPair:2,variant:0,siteNavMode:'hamburger',siteButtonLook:'quiet',siteCardFinish:'solid',siteHeroGrid:'grid',sitePortraitLabel:'Portfolio',
       brand:'Your name',headline:'Projects, research and learning.',description:'Mention your field, the problems you explore and the kind of opportunity you are seeking.',audience:'Student · Early-career · Research',
       entries:[['Featured project','Name the study or challenge, your method and what you learned.'],['Education','Add your real institution, programme and dates.'],['Skills and tools','List only skills you can demonstrate and link to relevant work.']].map(([title,detail])=>({title,detail})),
       siteCustomPages:[page('curriculum-vitae','CV','Add education, experience, training and relevant projects.\n\nCheck dates and remove placeholder text before sharing.'),page('research','Research','Describe your research question, method and contribution.\n\nInclude sources, actual results and limitations where useful.')]}},
  ];
  const byId=id=>additions.find(x=>x.id===id);
  S.websiteStarters=()=>[...additions.map(({id,type,art,title,label,description})=>({id,type,art,title,label,description})),...list()];
  S.siteStarter=id=>{const p=byId(id);return p?{...lookup(p.source),id:p.id,title:p.title,label:p.label,art:p.art,description:p.description}:lookup(id);};
  S.websiteStarterConfig=id=>{const p=byId(id);return p?{...config(p.source),...structuredClone(p.patch),siteStarter:p.id}:config(id);};
})(typeof window==='undefined'?globalThis:window);
