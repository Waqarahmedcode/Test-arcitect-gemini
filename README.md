# Signaldesk — Digital Product Studio

Signaldesk (V3, originally from `shandesignx/Digital-product-app`) with a **native Canva integration**
through the [Canva Connect APIs](https://www.canva.dev/docs/connect/).

- **Connect Canva** (Settings → Canva account) — OAuth login with PKCE, done on the server.
- **✦ Edit in Canva** (Design studio / Product generator → Live output) — sends the current visual
  to your Canva account as a new design at the same pixel size and saves the edit link on the product.
- **Export from Canva** (Saved library) — exports the linked design back as PNG.

The artwork arrives in Canva as one image layer. Canva's API has no way to turn an SVG into
separate editable layers, so add native Canva text and elements on top.

## Design studio (layered, Canva-editable)

Every visual product is generated as a **layered design** — separate text, shape, icon and photo
layers — instead of a flat image (`public/studio/`):

| Product | Files | Layout variants |
|---|---|---|
| Social media kit | square post, story, portrait carousel, link banner | Editorial split, Bold type, Photo card, Quote, Promo badge, Feature list |
| Logo / brand kit (name-based) | primary, reversed, horizontal lockup, icon/favicon, brand sheet | Monogram, Abstract mark (unique per name), Emblem, Wordmark, Icon stack, Crest |
| T-shirt designs | transparent print files (light + dark shirts, 4500×5400 PNG), front, dark and chest-logo mockups | Vintage badge, Bold stack, Retro sunset, Minimal line, Varsity, Streetwear |
| Profile kit | profile picture, LinkedIn banner, YouTube banner, link-in-bio | Clean, Bold, Gradient |
| Icon pack | sheet + 12 distinct icons (40-icon library built from editable shapes) | Soft tiles, Solid tiles, Badges, Plain glyphs |
| Landing page / business / portfolio | layered page (nav, hero, features, about, testimonial, pricing, contact, footer), mobile hero, responsive `index.html` with FAQ | Split hero, Centered, Dark premium |
| Poster, invitation, mockups | poster + square, card + story, framed poster + phone | 2–3 each |

Variety comes from 12 palettes (+ custom accent), 10 Google-font pairings, a **Shuffle** button and
keyword-matched icons (e.g. "coffee" → cup).

- **✎ Edit layers** — in-app editor: select, drag, resize, edit text/font/size/colour, add text,
  shapes, icons and photos, reorder, duplicate, delete, undo. Edits are saved per product.
- **✦ Edit in Canva** — builds a PPTX in the browser and imports it with Canva's Design Import API
  (`/api/canva/import`), so every element is editable in Canva. **Canva file (PPTX)** downloads the
  same file for Canva → Import.
- **Photos** — upload your own or search free CC0 / public-domain photos via Openverse
  (`/api/images/search`, proxied by `/api/images/file`; other licences are refused).
- **✦ Prompts & listing** — detailed AI prompts (hero image, design brief, copywriting, logo /
  T-shirt / icon concepts) and a marketplace listing (title ≤140 chars, 13 tags, description).
- **ZIP** — SVG, high-res PNG, Canva PPTX per design, `PROMPTS.md`, README and editable source.

## Apparel, quotes, Mockup Studio and listings

- **Illustrated quotes** (`public/studio/apparel.js`): vintage outdoor badge, mountain sunset, bold
  typography stack, contemporary streetwear, script & florals and a blank typography layout, with
  sample quotes across 10 niches. Illustrations (mountains, pines, banded suns, waves, laurels,
  dumbbells) are separate editable shapes. Each preset includes transparent print files for light
  and dark shirts (4500×5400 PNG), a 4:5 wall-art poster and a 1:1 post.
- **T-shirts** add a Retro gym variant; **logos** add Lettermark and Script wordmark alongside
  Monogram and Wordmark. **Planners** are layered (weekly, daily, habit tracker, monthly; Letter + A4).
- **Catalog labels** show where a preset sells, its format, sizes with aspect ratios and included
  files. Presets open straight in the layer editor.
- **Palette**: change the whole design's palette from the editor (colours keep their role and tint)
  or recolour a single layer.
- **New Brief / New Copy / New Design Idea** are separate; a new idea saves the previous design,
  including your edits, as a restorable revision. Text/layout edits to a print stay in sync with its
  light/dark sibling.
- **Mockup Studio** (`public/mockup-studio.html`, linked from the sidebar): T-shirt or hoodie, front
  and back, fixed cut and camera for every colour, independent garment colour, print colour, size and
  placement per side, print curvature, folds and lighting; separate 1600×1840 front/back PNGs; your
  own garment photo still works. "Add both to product bundle" makes mockups available (optional) to
  the ZIP and listing.
- **Bundle ZIP**: `source/` (SVG, Canva PPTX, JSON, website), `transparent/` and `png/` artwork,
  optional `mockups/`, `listing/` (listing.md, PROMPTS.md).
- **Listing drafts**: title, description, price, currency, platform, tags and asset checklist, saved
  per product and usable without mockups. Publishing stays disabled until a seller account is
  connected and always asks for confirmation.
- **Optional services**: `/api/ai/image` generates artwork with an explicit selection in Settings → Creative APIs
  (server-side only) and returns it as a replaceable layer; without keys everything else works.
  **Remove background** on photo layers shows a before/after preview before applying.
- **Asset pack import** (Settings): a ZIP of SVG/PNG/JPG becomes editable presets — SVG text and simple
  shapes become editable layers, other vector paths and PNGs become replaceable image layers.

## Creative ideas, 3D icons and multi-page sites

- **Visual brief** is auto-filled with a high-end direction (12 directions: glossy 3D, soft clay 3D,
  luxury editorial, cinematic night, isometric 3D world…) including lighting, camera, composition,
  palette and 8K quality notes. **✦ New design idea** changes the direction, brief, palette, fonts and
  layout in one click; **↻ New copy** rewrites headline, description, CTA and feature blocks;
  **✕ Clear** lets you write your own. The brief feeds ✦ Prompts & listing.
- **3D icons**: every icon can render with an extruded depth layer, gradient-lit faces and glossy or
  clay tiles — still separate, editable shapes (also in PPTX/Canva).
- **Websites** (business, portfolio, landing) are three linked pages — Home, About us, Contact us.
  In the preview, menu links switch pages; **✎ Edit** makes text editable and photos replaceable inside
  the page; edits are saved and included in the ZIP. **Open full page ↗** opens a full-size preview.
- **Templates** shows live presets in different layouts, directions and palettes; **↻ Shuffle gallery**.

## Bringing Canva edits back (Return navigation)

Canva's Export/Share menus can't contain a third-party "send to Signaldesk" option. Instead, Signaldesk
uses Canva's **Return navigation**: every "Open in Canva" link carries the product ID
(`correlation_state`), Canva shows a **Return to Signaldesk** button in the editor, and
`/api/canva/return` verifies Canva's signed `correlation_jwt` (public keys from `/v1/connect/keys`)
then exports the design as PPTX (`/api/canva/pull`) and reads it back into Signaldesk layers
(`public/studio/pptx-import.js`), so the Canva edits stay editable in the app. PNG/JPG/PDF exports are
still available from the Library.

Enable it once in the Developer Portal: your integration → **Return navigation** → turn on and set the
return URL to `https://<your-project>.vercel.app/api/canva/return`.

## Layout

```
public/index.html      the Signaldesk app (single file, no build step)
api/canva/login.js     GET  → redirects to Canva's consent screen
api/canva/callback.js  GET  → exchanges the code for tokens, stores them in encrypted cookies
api/canva/status.js    GET  → { configured, connected, displayName }
api/canva/design.js    POST → PNG body → upload asset → create design → { design.editUrl }
api/canva/export.js    POST → { designId, format } → export job → { urls }
api/canva/import.js    POST → PPTX body → design import job → editable Canva design
api/images/*.js        CC0 / public-domain photo search and proxy (Openverse)
public/studio/*.js     layered design engine: templates, renderers, PPTX, editor, prompts, HTML
api/canva/logout.js    POST → revokes the token and clears cookies
lib/                   shared helpers (cookie encryption, token refresh, job polling)
test/                  node:test suite with a mocked Canva API (`npm test`)
```

Canva tokens never reach the browser. They are encrypted with AES-256-GCM into `HttpOnly`, `Secure`
cookies limited to `/api/canva`, and refreshed automatically. There is no database.

## Setup

### 1. Create a Canva Connect integration

1. Open the [Canva Developer Portal](https://www.canva.com/developers/integrations/connect-api)
   → **Your integrations** → **Create an integration**. This is a *Connect integration*, not a Canva app.
2. **Configuration:** note the **Client ID**, then **Generate secret** and copy it.
3. **Scopes:** enable `profile:read`, `asset:read`, `asset:write`, `design:meta:read`,
   `design:content:read` and `design:content:write`.
4. **Authentication → Redirect URLs:** add
   - `https://<your-project>.vercel.app/api/canva/callback`
   - `http://127.0.0.1:3000/api/canva/callback` for local development. Canva requires `127.0.0.1`, not `localhost`.

While the integration is private, only you and members of your Canva team can connect. Submit it for
review in the portal to let anyone connect.

### 2. Deploy to Vercel

1. Import this repository in Vercel. Use framework preset **Other** with no build command. `vercel.json` serves `public/`.
2. **Settings → Environment Variables** — add the four values from `.env.example`:
   `CANVA_CLIENT_ID`, `CANVA_CLIENT_SECRET`, `CANVA_REDIRECT_URI`, `SESSION_SECRET`.
   Generate `SESSION_SECRET` with
   `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
3. Redeploy, open the site, then go to **Settings → Connect Canva**.

### Local development

```sh
npm i -g vercel
cp .env.example .env.local   # fill in, with CANVA_REDIRECT_URI=http://127.0.0.1:3000/api/canva/callback
vercel dev                   # then open http://127.0.0.1:3000
npm test
```

Opening `public/index.html` directly or from GitHub Pages still works. Everything except Canva runs
in the browser, and the Canva card says the server is not available.

## Limits

- Images up to 4.4 MB per send (Vercel request body limit), 40–8000 px per side.
  Larger artwork is scaled down to fit.
- Canva rate limits: 20 designs and 30 uploads per user per minute.
- Website/HTML products can't be sent yet. Only SVG visual products can (social, Canva-style, logo,
  mockup, invitation, font, icons).

## Changes from the original V3

- Fixed: SVGs failed to render when the brand name contained `&`, which includes the default
  "Form & Field". The name was escaped and then uppercased into `&AMP;`. This also broke **PNG preview**.
- Removed the four duplicate HTML copies. The REVEL and fall-line-house files are separate projects and were not copied.

## Creative API settings (Preview)

- Settings → Creative APIs sits next to Canva and does not change Canva OAuth. Paste keys only in the password fields on the authenticated private Preview. Keys are AES-GCM encrypted, bound to the HTTPS origin and browser cookie, and excluded from workspace backups. They expire after up to 90 days, or may be removed. Reopening Creative APIs while at most 30 days remain renews the encrypted credential without calling the provider. A removed model choice never erases the saved key. Keep the private branch alias and effective encryption secret unchanged across code deployments; switching either invalidates existing sessions. Do not reuse an exposed key. Set `AI_CONNECTOR_SESSION_SECRET` (at least 32 random characters) on the private deployment, or use the existing `SESSION_SECRET` with a separate derived encryption key. Without a suitable secret, saving is disabled. No global environment-provided generation key or automatic fallback is used by these endpoints.
- The model menus are a supported catalog, not an entitlement list. Check saved models fetches only provider metadata; it is not a generation, quota or billing test. The text-model choice can power the optional Quote Writing control, with explicit confirmation and three validated suggestions. Other editors do not invoke it automatically. Image generation applies the selected image model only after a separate one-image confirmation, with no automatic retry. Treat image calls as potentially billable. No served text/image is part of a secret backup.
- Custom Connector is a future adapter slot. It does not accept arbitrary URLs or keys, and dispatches no traffic. Add only audited provider-specific adapters. Existing templates and Canva remain independent.

### Cross-device preview vault
Creative APIs retains browser mode. Owner Vault on the stable protected Preview hostname accepts only the configured owner email via a Neon Auth one-time code. After sign-in a saved browser credential can be moved explicitly. A cloud key is encrypted at rest in a dedicated Neon database and never returned by API or included in export. The separate vault sign-out clears access on this browser, not the saved key. Cloud Remove applies to all signed-in browsers and is not provider revocation. No API billing data is read automatically. Production, Canva callback and the existing editor have not been changed.
