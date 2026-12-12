/* Signaldesk Studio — creative ideas.
 * Generates high-end visual briefs (3D, ultra-realistic, editorial…) and fresh
 * copy. Every click on "New design idea" picks a new direction and changes the
 * brief, palette, fonts, layout and art at the same time, so each idea looks
 * genuinely different.
 */
(function (root) {
  'use strict';
  const S = root.Studio;

  const DIRECTIONS = [
    { name: 'Glossy 3D studio', style: 'Soft studio', palettes: [0, 1, 4, 7, 10], render: 'ultra-realistic 3D render, glossy ceramic and frosted-glass objects, physically based materials, subtle caustics and reflections' },
    { name: 'Soft clay 3D', style: 'Soft studio', palettes: [6, 10, 2, 4, 0], render: 'matte clay 3D render, rounded inflated shapes, soft ambient occlusion, pastel subsurface scattering, playful and tactile' },
    { name: 'Luxury editorial', style: 'Editorial', palettes: [3, 11, 8, 5], render: 'high-end editorial still life, polished marble, brushed brass and silk, magazine-cover precision' },
    { name: 'Cinematic night', style: 'Bold', palettes: [7, 1, 10, 3], render: 'cinematic photorealistic scene, neon rim light, volumetric haze, wet reflective surfaces, anamorphic bokeh' },
    { name: 'Natural organic', style: 'Editorial', palettes: [5, 9, 8, 0], render: 'photorealistic lifestyle shot, linen, oak and stoneware, botanical shadows, warm morning window light' },
    { name: 'Futuristic glass', style: 'Minimal', palettes: [10, 4, 7, 1], render: 'ultra-realistic 3D glassmorphism, translucent layered panels, iridescent gradients, floating interface cards' },
    { name: 'Bold pop 3D', style: 'Bold', palettes: [7, 2, 6, 11], render: 'bold pop-art 3D, chunky geometric forms, saturated flat colours, crisp hard shadows' },
    { name: 'Scandinavian minimal', style: 'Minimal', palettes: [11, 0, 5, 4], render: 'minimal photorealistic interior vignette, pale wood, soft neutrals, generous negative space' },
    { name: 'Retro 70s warmth', style: 'Soft studio', palettes: [2, 8, 5, 3], render: 'retro 1970s inspired 3D illustration, sunburst curves, grainy film texture, warm analog tones' },
    { name: 'Premium product hero', style: 'Editorial', palettes: [3, 0, 1, 9], render: 'hyper-realistic product hero on a sculpted pedestal, seamless backdrop, rim light, soft floor reflection' },
    { name: 'Isometric 3D world', style: 'Soft studio', palettes: [4, 0, 10, 6], render: 'isometric miniature 3D diorama, tilt-shift depth of field, toy-like detail, clean bevelled edges' },
    { name: 'Monochrome architecture', style: 'Minimal', palettes: [11, 3, 1], render: 'monochrome architectural photography, concrete curves, dramatic light and shadow geometry' },
  ];
  const LIGHTING = ['soft three-point studio lighting with a large overhead softbox', 'golden-hour side light with long gentle shadows', 'diffused north-window daylight', 'dramatic chiaroscuro key light with a cool rim light', 'bright high-key lighting with soft contact shadows', 'colour-gel lighting in the brand accent with a warm fill'];
  const CAMERA = ['85 mm lens at f/2.8, shallow depth of field', '50 mm lens, eye-level, natural perspective', 'top-down flat-lay composition', 'low three-quarter hero angle, 35 mm lens', 'macro detail at 100 mm, creamy bokeh', 'wide 24 mm establishing view with leading lines'];
  const COMPOSITION = ['rule of thirds with clear negative space for the headline', 'centred symmetrical hero with breathing room', 'diagonal dynamic composition guiding the eye to the call to action', 'layered foreground, mid-ground and background for depth', 'minimal single focal object on a seamless background'];
  const MOOD = ['confident and premium', 'calm, warm and trustworthy', 'energetic and optimistic', 'sophisticated and understated', 'playful and friendly', 'bold and unforgettable'];
  const SUBJECT = {
    social: 'a scroll-stopping campaign visual', quote: 'an illustrated quote graphic with a vintage outdoor or bold typographic illustration', canva: 'an eye-catching poster visual', logo: 'a symbol concept built around a {icon} motif',
    tshirt: 'a bold print graphic built around a {icon} motif', profile: 'a polished personal brand backdrop', icons: 'a cohesive set of {icon}-themed 3D icons',
    landing: 'a hero image for the landing page', business: 'a hero image for the business website', portfolio: 'a hero image for a creative portfolio',
    invitation: 'an elegant invitation backdrop', mockup: 'a realistic product mockup scene',
  };

  function brief(c, dir, r) {
    r = r || S.rng(`${c.brand}|brief|${c.ideaSeed || 0}`);
    dir = dir || DIRECTIONS[r.int(DIRECTIONS.length)];
    const pal = S.palette(c), icon = S.iconFor(`${c.brand} ${c.headline} ${c.audience}`, c.brand);
    const subject = (SUBJECT[c.category] || 'a premium hero visual').replace('{icon}', icon);
    return [
      `Visual direction: ${dir.name}.`,
      `Create ${subject} for "${c.brand}" — ${c.headline}`,
      `Render: ${dir.render}.`,
      `Lighting: ${r.pick(LIGHTING)}. Camera: ${r.pick(CAMERA)}.`,
      `Composition: ${r.pick(COMPOSITION)}. Mood: ${r.pick(MOOD)}, made for ${c.audience || 'a modern audience'}.`,
      `Palette: ${pal.name} — ${pal.p}, ${pal.a}, ${pal.d}, ${pal.s}.`,
      'Quality: ultra-high definition 8K, crisp micro-detail, realistic materials, no text, no logos, no watermark.',
    ].join('\n');
  }

  // A completely new idea: direction, brief, palette, fonts, layout and art seed.
  function newIdea(c) {
    const ideaSeed = (c.ideaSeed || 0) + 1;
    const r = S.rng(`${c.brand}|idea|${ideaSeed}`);
    const dir = DIRECTIONS[(S.hash(c.brand) + ideaSeed * 7) % DIRECTIONS.length];
    const variants = (S.variants(c.category) || [0, 1, 2]).length;
    const prevVariant = +c.variant || 0;
    let variant = r.int(variants);
    if (variants > 1 && variant === prevVariant) variant = (variant + 1) % variants;
    const pairs = S.STYLE_FONTS[dir.style] || [0];
    const next = { ...c, ideaSeed, style: dir.style, scheme: r.pick(dir.palettes), accent: '', variant, seed: r.int(1e6), fontPair: String(r.pick(pairs)), direction: dir.name };
    next.prompt = brief(next, dir, r);
    return next;
  }

  // ---------- copy ----------
  const HEADLINES = {
    tshirt: ['Stay curious.', 'Good vibes only.', 'Made for the bold.', 'Born to create.', 'Less talk, more art.', 'Keep it wild.', 'Find your light.', 'Dream loud.'],
    invitation: ['You’re invited to celebrate', 'Join us for an evening to remember', 'Save the date', 'Let’s celebrate together'],
    logo: ['Crafted with intention.', 'Quality you can feel.', 'Built to last.', 'Simply exceptional.'],
    get quote() { return S.QUOTES ? Object.values(S.QUOTES).flat() : ['Stay wild']; },
    default: ['Make room for better ideas.', 'Designed to stand out.', 'Small details. Big impact.', 'Your brand, beautifully told.', 'Create more. Stress less.', 'Where great work begins.',
      'Built for people who care.', 'Ideas worth sharing.', 'The smarter way to grow.', 'Beautiful by design.', 'Bring your vision to life.', 'Effortless, every day.'],
  };
  const DESCRIPTIONS = [
    'Thoughtful design for ambitious people. A refined collection built to make your next project feel effortless.',
    'Premium, ready-to-use designs that save hours of work and help {audience} look professional from day one.',
    'Everything {brand} needs to launch with confidence — polished visuals, clear messaging and a consistent style.',
    'Modern, flexible and easy to edit. Swap the text, colours and photos in minutes and make it truly yours.',
    'Crafted with care for {audience}: bold where it matters, calm where it counts, and beautiful everywhere.',
  ];
  const CTAS = ['Explore the collection', 'Get started', 'Shop now', 'Discover more', 'Book a call', 'Start free', 'See the work', 'Join the list'];
  const ENTRIES = [
    ['Strategy & direction', 'Clear ideas shaped into a purposeful identity.'], ['Design & systems', 'A cohesive visual language for every touchpoint.'],
    ['Digital experiences', 'Elegant, accessible products built for real people.'], ['Fast delivery', 'Ready to use in minutes, not weeks.'],
    ['Fully editable', 'Change every colour, font and photo in Canva.'], ['Premium quality', 'High-resolution files for print and screen.'],
    ['Friendly support', 'Real help whenever you need it.'], ['Secure & private', 'Your data stays yours, always.'],
    ['Made for growth', 'Scales with you from launch to leader.'], ['Eco-conscious', 'Thoughtful choices for people and planet.'],
    ['Award-worthy craft', 'Details that make customers stop and look.'], ['Global reach', 'Designed to work beautifully anywhere.'],
  ];
  function newCopy(c) {
    const copySeed = (c.copySeed || 0) + 1, r = S.rng(`${c.brand}|copy|${copySeed}`);
    const fill = (t) => t.replace('{audience}', c.audience || 'creators').replace('{brand}', c.brand || 'your brand');
    const heads = c.category === 'quote' ? HEADLINES.quote : (HEADLINES[c.category] || []).concat(HEADLINES.default);
    let headline = r.pick(heads);
    if (headline === c.headline) headline = heads[(heads.indexOf(headline) + 1) % heads.length];
    const pool = [...ENTRIES].sort(() => r() - 0.5).slice(0, Math.max(3, (c.entries || []).length || 3));
    return { ...c, copySeed, headline, description: fill(r.pick(DESCRIPTIONS)), cta: r.pick(CTAS), entries: pool.map(([title, detail]) => ({ title, detail })) };
  }

  S.DIRECTIONS = DIRECTIONS;
  S.brief = brief;
  function visualOptions(c, instruction = '', count = 3) {
    const names=S.variants(c.category)||[], website=['business','portfolio','landing'].includes(c.category);
    const n=Math.min(Math.max(1,Number(count)||1),4,website?3:names.length||3);
    const note=typeof instruction==='string'?instruction.trim().slice(0,800):'';
    const styles={minimal:'Minimal',bold:'Bold',editorial:'Editorial','soft studio':'Soft studio'};
    const hint=styles[/\b(minimal|bold|editorial|soft studio)\b/i.exec(note)?.[1].toLowerCase()];
    const orient=/\b(square|portrait|landscape)\b/i.exec(note)?.[1].toLowerCase();
    let draft=structuredClone(c);
    return Array.from({length:n},(_,i)=>{
      draft=newIdea(draft);
      const variant=website?i:names.length?((+c.variant||0)+i+1)%names.length:i;
      const next={...draft,variant,customVisualInstruction:note,
        ...(website?{heroStyle:i===2?'editorial-poster':'default'}:{}),
        ...(hint?{style:hint,fontPair:String((S.STYLE_FONTS[hint]||[0])[0])}:{}),
        ...(orient?{format:orient[0].toUpperCase()+orient.slice(1)}:{})};
      next.prompt=brief(next)+(note?'\n\nCustom instructions: '+note:'');
      return {config:next,label:website?['Classic split','Centered hero','Dark editorial'][i]:(names[variant]||next.direction)};
    });
  }
  S.newIdea = newIdea;
  S.visualOptions = visualOptions;
  const MOODS = {
    calm:['Make room for a quieter kind of progress.','Slow steps still carry you forward.','Build a little peace into the plan.','A clear morning starts with one small choice.','Leave a little room for the good things.','Pause long enough to notice what works.'],
    bold:['Build what you wish existed.','Be clear enough to stand out.','Make the move you keep planning.','Do the work that carries your name well.','Make something worth pointing to.','Your next move does not need an audience.'],
    warm:['Good things grow when we make room for each other.','Bring a little kindness to the hard parts.','Make a home for the ideas you love.','The smallest gestures leave the longest light.','Create something someone can keep.','Start with the people you want to help.'],
  };
  const SECTORS = {
    general:{label:'General', lines:null},
    it:{label:'IT and technology', lines:['Keep the code clean and the coffee close.','Make the build boring in the best way.','Fix the bug, then write the test.','Ship small. Learn fast.','There is always one more edge case.','Think clearly before you type.']},
    engineering:{label:'Engineering', lines:['Good ideas need good tolerances.','Build it to work, not just to impress.','Draw. Measure. Make. Repeat.','A better question makes a better prototype.','Design for the day it goes wrong.','Strong ideas earn their load test.']},
    healthcare:{label:'Healthcare teams', lines:['Care starts with listening.','Steady hands. Kind words.','Good care is always a team effort.','Small acts of care matter.','Skill in the work. Kindness in the room.','Listen first. Show up with care.']},
    students:{label:'Students', lines:['Progress is a page at a time.','Ask the question you almost skipped.','Small notes build big ideas.','Curious today. Capable tomorrow.','Leave room for better questions.','Practice makes the next step easier.']},
    workplace:{label:'Workplace teams', lines:['Work well. Leave room for life.','Good teams make the work clearer.','Make space for the next good idea.','Clear plans beat crowded calendars.','The best work is rarely done alone.','Leave the team stronger than you found it.']},
    wellness:{label:'Health and wellness',lines:['Build a habit you can keep.','Movement is a kind of care.','Rest is useful work.','Small routines matter.','Make time to feel well.','Start with a kinder pace.']},
    lifestyle:{label:'Everyday lifestyle',lines:['Make more room for life.','Dress for the day you want.','The good days are made of small things.','Keep the good parts simple.','A little less noise. A little more life.','Take the scenic way today.']},
    gym:{label:'Gym and fitness', lines:['One rep at a time.','Build strength, not excuses.','Rest is part of the work.','Show up for the next set.','Go steady. Get stronger.','Progress has its own pace.']},
  };
  S.QUOTE_SECTORS=Object.fromEntries(Object.entries(SECTORS).map(([k,v])=>[k,v.label]));
  S.socialPrompt=(c,round=0)=>{
    const looks=[
      'Editable editorial type with a split grid and generous negative space',
      'Create a high-definition 3D render of a simple premium object for the hero image; use soft studio shadows',
      'Editable bold typographic hierarchy with a strong focal card and contrasting accents',
      'A layered paper-cut composition with tactile surfaces and controlled depth',
    ];
    const themes=['Studio daylight','Architectural shadow','Warm material palette','Cool high-contrast lighting'];
    const n=Math.max(0,Math.floor(Number(round)||0)), k=n%looks.length;
    return 'Platform: '+(c.socialPlatform||'all formats')+'. Brand: '+c.brand+'. Subject: '+c.headline+
      '. '+looks[k]+'. '+themes[Math.floor(n/looks.length)%themes.length]+'. Keep type, logo and editable shapes on separate layers. Keep the subject in the safe area. Export an editable vector master and a separate PNG preview. '+(c.customVisualInstruction||'');
  };
  S.quoteOptions=(c,mood,batch=0,lines=null)=>{
    const key=Object.hasOwn(MOODS,mood)?mood:'calm';
    const round=Math.max(0,Math.floor(Number(batch)||0));
    const offset=(round%2)*3;
    const sector=Object.hasOwn(SECTORS,c.quoteSector)?c.quoteSector:'general';
    const pool=SECTORS[sector].lines, order=key==='bold'?[1,4,0,3,5,2]:key==='warm'?[3,2,5,0,4,1]:[0,1,2,3,4,5];
    const category=['tshirt','social'].includes(c.category)?c.category:'quote';
    return visualOptions({...c,category,ideaSeed:(+c.ideaSeed||0)+round*3},'',3).map((v,idx)=>{
      const headline=lines?.[idx]||(pool?pool[order[offset+idx]]:MOODS[key][offset+idx]);
      const next={...v.config,headline,quoteMood:key,quoteSector:sector,...(category==='tshirt'&&sector==='gym'&&idx===0?{variant:6}:{})};next.prompt=brief(next);
      return {...v,config:next};
    });
  };
  S.newCopy = newCopy;
})(typeof window !== 'undefined' ? window : globalThis);
