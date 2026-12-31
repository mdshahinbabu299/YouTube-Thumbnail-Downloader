# SaveFast · YouTube Thumbnail Downloader

Static Astro site + one Cloudflare Pages Function (`functions/api/thumb.js`).
Live at https://savefast.shahinlab.cv

## Local development (works in Termux on Android)

```bash
pkg install nodejs-lts git      # Termux only; needs Node >= 22.12
cd apps/web
npm install
npm run dev                     # http://localhost:4321 (also on your LAN via --host)
```

`npm run dev` also serves `/api/thumb`, using the same handler as the Pages Function,
so the Download buttons work locally without Wrangler (Wrangler's workerd runtime does not run on Android).

Production-like check:

```bash
npm run build                   # outputs ./dist
npm run serve                   # serves ./dist + /api/thumb at http://localhost:4321
npm test                        # parser + function tests (node:test, no extra deps)
```

## Cloudflare Pages settings

| Setting | Value |
| --- | --- |
| Framework preset | Astro |
| Root directory | `apps/web` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node version | `22` (from `.nvmrc`; or set env var `NODE_VERSION=22`) |
| Functions directory | `functions` (auto-detected inside the root directory) |

Optional environment variable: `BLOCKED_IDS` = comma-separated video IDs to refuse with HTTP 451 (DMCA takedowns). Redeploy after changing it.

Then add the custom domain `savefast.shahinlab.cv` under the project's Custom domains tab.

## Where things live

- `src/config/site.json` – brand-wide text (name, emails, nav, footer, disclaimer). Shared by all tools.
- `src/config/tool.json` – this tool's copy (meta, hero, UI strings, sizes, how-to, FAQ).
- `src/lib/parseVideoId.js` – URL/ID parser used in the browser.
- `src/scripts/thumbnail-tool.js` – the only client-side script.
- `functions/api/thumb.js` – whitelisted download proxy (`/api/thumb?id=&q=`).
- `public/_headers` – security headers + CSP + asset caching. `public/_redirects` – `/sitemap.xml` → `/sitemap-index.xml`.
