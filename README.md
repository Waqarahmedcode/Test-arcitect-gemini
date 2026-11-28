# Signaldesk — Digital Product Studio

Signaldesk (V3, originally from `shandesignx/Digital-product-app`) with a **native Canva integration**
through the [Canva Connect APIs](https://www.canva.dev/docs/connect/).

- **Connect Canva** (Settings → Canva account) — OAuth login with PKCE, done on the server.
- **✦ Edit in Canva** (Design studio / Product generator → Live output) — sends the current visual
  to your Canva account as a new design at the same pixel size and saves the edit link on the product.
- **Export from Canva** (Saved library) — exports the linked design back as PNG.

The artwork arrives in Canva as one image layer. Canva's API has no way to turn an SVG into
separate editable layers, so add native Canva text and elements on top.

## Layout

```
public/index.html      the Signaldesk app (single file, no build step)
api/canva/login.js     GET  → redirects to Canva's consent screen
api/canva/callback.js  GET  → exchanges the code for tokens, stores them in encrypted cookies
api/canva/status.js    GET  → { configured, connected, displayName }
api/canva/design.js    POST → PNG body → upload asset → create design → { design.editUrl }
api/canva/export.js    POST → { designId, format } → export job → { urls }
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
3. **Scopes:** enable `asset:read`, `asset:write`, `design:content:read` and `design:content:write`.
   Signaldesk requests exactly these four; Canva rejects the login if it asks for a scope the
   integration doesn't have. Optional: enable `profile:read` too and add it to `SCOPES` in
   `lib/canva.js` to show the connected account's name in Settings.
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
