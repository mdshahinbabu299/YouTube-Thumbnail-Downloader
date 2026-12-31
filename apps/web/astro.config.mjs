import { defineConfig, passthroughImageService } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import site from './src/config/site.json' with { type: 'json' };
import { handleThumbRequest } from './functions/api/thumb.js';

/**
 * Dev-only integration: serves /api/thumb during `astro dev` using the exact
 * same handler as the Cloudflare Pages Function. Wrangler/workerd does not run
 * on Android (Termux), so this keeps local testing dependency-free.
 */
function devThumbApi() {
  return {
    name: 'savefast-dev-thumb-api',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use(async (req, res, next) => {
          if (!req.url || !req.url.startsWith('/api/thumb')) return next();
          try {
            const request = new Request(new URL(req.url, 'http://localhost'), { method: req.method });
            const response = await handleThumbRequest(request, {});
            res.statusCode = response.status;
            response.headers.forEach((value, key) => res.setHeader(key, value));
            if (req.method === 'HEAD' || !response.body) return res.end();
            res.end(Buffer.from(await response.arrayBuffer()));
          } catch (err) {
            next(err);
          }
        });
      },
    },
  };
}

export default defineConfig({
  site: site.siteUrl,
  output: 'static',
  trailingSlash: 'never',
  // Keep author whitespace between text and inline tags intact.
  compressHTML: false,
  build: {
    format: 'file',
    inlineStylesheets: 'always',
  },
  // No sharp / native image binaries needed (Termux friendly).
  image: {
    service: passthroughImageService(),
  },
  vite: {
    build: {
      // Keep scripts as external files so the strict CSP (script-src 'self') works.
      assetsInlineLimit: 0,
    },
  },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404'),
      changefreq: 'monthly',
      lastmod: new Date(),
    }),
    devThumbApi(),
  ],
});
