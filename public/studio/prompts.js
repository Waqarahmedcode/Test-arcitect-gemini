/* Signaldesk Studio — automatic prompt and listing generation.
 * Builds detailed, ready-to-paste prompts from the product's brand, audience,
 * palette, fonts and chosen layout, plus a marketplace listing kit.
 */
(function (root) {
  'use strict';
  const S = root.Studio;
  const KIND = {
    social: 'social media template kit (square post, story, portrait carousel and link banner)',
    quote: 'illustrated quote design (print files, wall art poster and social post)',
    canva: 'editable poster and square social template',
    logo: 'logo and brand identity kit (primary, reversed, horizontal lockup, icon mark, brand sheet)',
    tshirt: 'T-shirt graphic for print-on-demand (transparent print file plus mockups)',
    profile: 'social profile kit (profile picture, LinkedIn banner, YouTube banner, link-in-bio page)',
    icons: 'editable icon set',
    landing: 'landing page template with hero, features, about, testimonial, pricing and contact sections',
    business: 'business website template', portfolio: 'portfolio website template',
    invitation: 'event invitation (card and story)', mockup: 'product mockup scene',
  };
  const SIZES = {
    social: '1080×1080, 1080×1920, 1080×1350 and 1200×628 px', canva: '1080×1350 and 1080×1080 px', logo: '1080×1080 and 1600×600 px',
    tshirt: '4500×5400 px at 300 DPI, transparent background', profile: '1080×1080, 1584×396, 2560×1440 and 1080×1920 px',
    icons: '512×512 px per icon', landing: '1440 px wide desktop and 390 px mobile', invitation: '1080×1350 and 1080×1920 px', mockup: '1600×1200 px',
  };
  const PLATFORM = { social: 'Etsy, Creative Market', canva: 'Etsy, Creative Fabrica', logo: 'Etsy, Creative Market', tshirt: 'Redbubble, Etsy, Merch by Amazon', profile: 'Etsy, Gumroad',
    icons: 'Creative Market, Envato Elements', landing: 'Gumroad, Envato Market', business: 'Gumroad, Envato Market', portfolio: 'Gumroad, Envato Market', invitation: 'Etsy', mockup: 'Creative Market' };

  // Catalog labels: where it sells, what format it is and what the buyer receives
  const CATALOG = {
    quote: { platforms: 'Etsy · Redbubble · Merch by Amazon · Printful', format: 'Print-ready PNG + editable SVG/PPTX' },
    tshirt: { platforms: 'Redbubble · Merch by Amazon · Printful · Etsy', format: 'Transparent PNG 4500×5400 + editable source' },
    logo: { platforms: 'Etsy · Creative Market · Fiverr delivery', format: 'Editable logo kit (SVG, PNG, PPTX)' },
    social: { platforms: 'Instagram · Facebook · Pinterest · Etsy', format: 'Canva-editable social templates' },
    canva: { platforms: 'Etsy · Creative Fabrica', format: 'Canva-editable poster template' },
    profile: { platforms: 'LinkedIn · YouTube · Instagram', format: 'Profile & banner kit' },
    icons: { platforms: 'Creative Market · Envato Elements', format: '3D icon set (SVG, PNG, PPTX)' },
    landing: { platforms: 'Gumroad · Envato Market', format: '3-page HTML site + layered layout' },
    business: { platforms: 'Gumroad · Envato Market · client work', format: '3-page HTML site with products & prices' },
    portfolio: { platforms: 'Gumroad · Envato Market', format: '3-page HTML portfolio' },
    invitation: { platforms: 'Etsy', format: 'Printable + story invitation' },
    mockup: { platforms: 'Creative Market', format: 'Mockup scenes' },
    planner: { platforms: 'Etsy · Gumroad', format: 'Printable planner pages (PDF-ready PNG)' },
  };
  const ratio = (w, h) => { const g = (a, b) => (b ? g(b, a % b) : a), d = g(Math.round(w), Math.round(h)); const r = `${Math.round(w / d)}:${Math.round(h / d)}`; return r.length > 7 ? `${(w / h).toFixed(2)}:1` : r; };
  function catalogInfo(c) {
    const info = CATALOG[c.category] || { platforms: 'Etsy · Gumroad', format: 'Digital download' };
    const ds = S.designs(c).filter((d) => !d.folder);
    const sizes = [...new Set(ds.map((d) => `${d.doc.w}×${d.doc.h} (${ratio(d.doc.w, d.doc.h)})`))];
    const files = ds.map((d) => d.label);
    return { ...info, sizes, files };
  }
  S.CATALOG = CATALOG;
  S.catalogInfo = catalogInfo;

  function prompts(c) {
    const pal = S.palette(c), f = S.fonts(c, S.rng(`${c.brand}|fonts|${c.seed || 0}|${c.variant || 0}`));
    const kind = KIND[c.category] || 'digital product', variant = (S.variants(c.category) || [])[+c.variant || 0] || c.style || 'Editorial';
    const colours = `${pal.name} palette — primary ${pal.p}, accent ${pal.a}, dark ${pal.d}, soft ${pal.s}, light ${pal.l}`;
    const topics = (c.entries || []).map((e) => e.title).filter(Boolean).join(', ');
    const subject = c.prompt?.trim() || `${c.brand}: ${c.headline}`;
    const icon = S.iconFor(`${c.brand} ${c.headline} ${c.audience} ${c.prompt || ''}`, c.brand);
    const list = [
      { title: 'Hero image (AI image generator)', text:
`Create a premium, photorealistic hero image for "${c.brand}" — ${subject}.
Audience: ${c.audience}. Mood: ${c.style || 'Editorial'}, confident, modern, uncluttered.
Composition: rule of thirds, generous negative space on the left for a headline, shallow depth of field, soft studio lighting with gentle shadows.
Colour grading: match the ${colours}.
Details: tactile materials, realistic textures, no text, no logos, no watermarks, no people's faces unless essential.
Format: ${c.category === 'social' ? '4:5 vertical' : '16:9 landscape'}, high resolution.
Negative prompt: blurry, distorted hands, extra limbs, text, letters, watermark, logo, oversaturated, low quality.` },
      { title: 'Design brief (Canva / designer)', text:
`Design a ${kind} for "${c.brand}" in the "${variant}" style.
Headline: "${c.headline}". Supporting copy: "${c.description}". Call to action: "${c.cta}".
Audience: ${c.audience}. Key points: ${topics || 'n/a'}.
Typography: headings in ${f.h}${f.upper ? ' (uppercase)' : ''}, body in ${f.b}. Clear hierarchy, max two typefaces.
Colours: ${colours}. Keep text contrast at WCAG AA or better.
Imagery: one strong focal image or illustration; supporting icon theme "${icon}".
Sizes: ${SIZES[c.category] || 'standard sizes for the product'}.
Deliver every element as a separate editable layer (text, shapes, photos) — no flattened images.` },
      { title: 'Copywriting', text:
`Write marketing copy for "${c.brand}", aimed at ${c.audience}.
Tone: ${c.style === 'Bold' ? 'punchy and energetic' : c.style === 'Minimal' ? 'calm, precise and minimal' : 'warm, premium and confident'}.
Give me: 5 headline options (max 8 words), 3 subheadings (max 18 words), 3 calls to action (max 4 words),
an About section (70–90 words), 3 feature blurbs for: ${topics || 'the main benefits'} (max 20 words each),
and 2 short customer testimonials (clearly marked as samples to replace with real reviews).
Avoid clichés, exaggerated claims and invented statistics.` },
    ];
    if (c.category === 'logo') list.push({ title: 'Logo concepts', text:
`Generate 6 distinct logo concepts for "${c.brand}" (${c.audience}).
Include: a monogram using the initials "${S.initials(c.brand)}", an abstract geometric mark, an emblem/badge, a pure wordmark, an icon-based mark built around a "${icon}" motif, and a crest.
Flat vector style, works in one colour, legible at 32 px, ${colours}. Show each on light and dark backgrounds. No gradients in the primary version, no stock clip-art.` });
    if (c.category === 'tshirt') list.push({ title: 'T-shirt graphic', text:
`Design a print-ready T-shirt graphic for "${c.brand}" in a "${variant}" style.
Main text: "${String(c.headline).toUpperCase()}". Motif: ${icon}. Limited palette (max 3 inks): ${pal.d}, ${pal.p}, ${pal.a}.
Transparent background, 4500×5400 px at 300 DPI, bold silhouettes, no thin lines under 2 pt, no gradients (screen-print friendly).
Provide a light-shirt and a dark-shirt version plus a small left-chest logo.` });
    if (c.category === 'icons') list.push({ title: 'Icon set', text:
`Design a cohesive set of 24 icons for "${c.brand}" covering: ${topics || 'core features'}, plus common UI actions.
Grid 24×24 with 2 px padding, consistent corner radius and stroke weight, filled and duotone variants using ${pal.p} and ${pal.a}.
Export SVG with separate editable shapes; name each file in kebab-case.` });
    list.push({ title: 'Marketplace listing', text: listingText(c) });
    return list;
  }

  function listing(c) {
    const kind = KIND[c.category] || 'digital product', short = kind.split(' (')[0].split(' for ')[0].split(' with ')[0];
    const words = `${c.brand} ${c.audience} ${short} ${c.category}`.toLowerCase().match(/[a-z][a-z-]{2,}/g) || [];
    const tags = [...new Set([`${short}`.slice(0, 20), 'editable template', 'canva template', 'instant download', c.category === 'tshirt' ? 'tshirt design' : 'digital download',
      `${(c.audience || '').toLowerCase()}`.slice(0, 20), 'small business', 'branding', 'modern design', ...words])].filter((t) => t && t.length <= 20).slice(0, 13);
    const title = `${c.brand} ${short.replace(/\b\w/g, (m) => m.toUpperCase())} | Editable Canva Template | ${c.audience || 'Instant Download'}`.slice(0, 140);
    const description = `${c.headline}\n\n${c.description}\n\nWhat's included:\n${(S.designs(c).filter((d) => !d.folder).map((d) => `• ${d.label} (${d.doc.w}×${d.doc.h}px)`).join('\n')) || '• Editable files'}\n• Canva-editable designs — every text, colour and image can be changed\n• PNG, SVG and PPTX files\n\nHow it works:\n1. Download instantly after purchase\n2. Open the Canva link or import the PPTX into Canva\n3. Edit text, colours, fonts and photos\n4. Download and use\n\nFonts used are free Google Fonts. Photos are CC0 / public domain or your own.`;
    return { title, tags, description, platforms: PLATFORM[c.category] || 'Etsy, Gumroad' };
  }
  function listingText(c) {
    const l = listing(c);
    return `Best marketplaces: ${l.platforms}\n\nTITLE (≤140 chars):\n${l.title}\n\nTAGS (13):\n${l.tags.join(', ')}\n\nDESCRIPTION:\n${l.description}`;
  }
  function markdown(c) {
    return `# ${c.brand} — prompts & listing kit\n\n` + prompts(c).map((p) => `## ${p.title}\n\n\`\`\`\n${p.text}\n\`\`\`\n`).join('\n');
  }
  S.prompts = prompts;
  S.listing = listing;
  S.promptsMarkdown = markdown;
})(typeof window !== 'undefined' ? window : globalThis);
