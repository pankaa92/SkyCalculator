# GroovyCore

An advanced dark-mode scientific, graphing, programmer, unit converter, matrix/statistics, and AI-powered mathematical workbench with mobile PWA installation support.

## Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```

The production build is generated in `dist/` with PWA service worker (`sw.js`), Web App Manifest (`manifest.webmanifest`), and relative asset paths (`base: './'`).

## Deploying to Cloudflare

GroovyCore supports both **Cloudflare Workers (with Static Assets)** and **Cloudflare Pages** (with Pages Functions under `/functions/api/*`) for full frontend + Equation AI hosting.

### Option A: Cloudflare Workers (Recommended — `wrangler.jsonc`)

1. Push the repository to GitHub or connect directly with Wrangler:
   - **Build command**: `npm run build`
   - **Deploy command**: `npx wrangler deploy`
2. Add your Gemini API key secret in Cloudflare:
   ```bash
   npx wrangler secret put GEMINI_API_KEY
   ```
   Or in the Cloudflare Dashboard under **Workers & Pages → groovycore → Settings → Variables and Secrets**.

### Option B: Cloudflare Pages

1. Connect the repository in **Workers & Pages → Create → Pages → Connect to Git**.
2. Set **Build command** to `npm run build` and **Build output directory** to `dist`.
3. Add `GEMINI_API_KEY` under **Settings → Environment variables** (Production & Preview) so `/functions/api/ai/*` routes power **Equation AI**.

## Deploying to GitHub Pages

This repository includes `.github/workflows/deploy.yml`, which automatically builds `dist/` and deploys static calculator, graphing, programmer, converter, and matrix features to GitHub Pages.
