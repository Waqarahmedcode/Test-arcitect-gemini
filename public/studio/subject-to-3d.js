(function(root){
  'use strict';
  const S=root.Studio;
  const clean=(v,max)=>String(v??'').replace(/\s+/g,' ').trim().slice(0,max);
  const angles={studio:'three-quarter tabletop camera and a believable contact shadow',aerial:'35–45° elevated angle, layered ground and stable perspective',front:'head-on studio camera with balanced perspective'};
  const presets={object:'Retain the recognisable silhouette, proportions, texture and exact joins; show material grain and believable reflections.',
   location:'Base the visible details on the supplied views. Preserve recognisable architecture, proportions and terrain only where supported. Treat unseen or uncertain details as artistic reconstruction, not a map or exact survey.',
   lettering:'Make the supplied name or letters the focal 3D object; preserve exact spelling and case. Use dimensional material and spacing, with no added words or brand emblems.'};
  S.subjectTo3dPrompt=({subject,kind='object',angle='studio',tone='editorial',label='',bakeText=false,use='hero'}={})=>{
    const name=clean(subject,150),copy=clean(label,58);
    if(!name)return '';
    const type=Object.hasOwn(presets,kind)?kind:'object';
    const layout=use==='social'?'Compose a square or portrait-safe layout for a social bundle; leave empty space for independent caption text.':'Compose a landscape website hero, with a clean text-safe region and a crop-safe subject fully in frame.';
    const light=tone==='tactile'?'Diffused softbox light and sculpted tactile materials; use one restrained transparent or glossy accent, not a generic UI.':tone==='dark'?'Controlled dark-studio lighting, with a distinct rim light and legible highlights.':'Directional editorial studio lighting, controlled highlights and a warm or neutral backdrop.';
    const inscription=type==='lettering'?'Render only the supplied name as a 3D typographic object; no extra text, buttons, branding or interface.':bakeText&&copy?'Include only the exact small inscription “'+copy+'” as a separate simple design element; do not imitate a known brand.':'Do not put words, logos, controls or typography in the artwork.'+(copy?' Leave a quiet area so “'+copy+'” can be added as editable website text.':'');
    return 'Create a photorealistic 3D-style still of '+name+'. '+presets[type]+' Use a '+(angles[angle]||angles.studio)+'. '+light+' '+layout+' '+inscription;
  };
})(typeof window==='undefined'?globalThis:window);
