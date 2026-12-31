# SaveFast — YouTube Thumbnail Downloader

SaveFast is a free, open-source tool to preview and download YouTube thumbnails as JPG images. Paste a video or Shorts link and choose from the available sizes, up to 1280 × 720 (HD). No sign-up or installation required.

**Live demo:** [savefast.shahinlab.cv](https://savefast.shahinlab.cv)

## Features

- Accepts YouTube watch, Shorts, live, embed, and `youtu.be` links, as well as 11-character video IDs.
- Previews available HD, SD, HQ, and MQ thumbnails before download.
- Built with Astro and deployed on Cloudflare Pages, with a Pages Function for JPG downloads.

## Run locally

Requires Node.js 22.12 or later.

```bash
cd apps/web
npm install
npm run dev
```

Open [localhost:4321](http://localhost:4321). See the [web app guide](apps/web/README.md) for testing, production builds, and Cloudflare Pages deployment.

## Repository layout

Each SaveFast tool lives in its own app under `apps/` and deploys to its own subdomain.

| App | Domain | Notes |
| --- | --- | --- |
| `apps/web` | https://savefast.shahinlab.cv | YouTube Thumbnail Downloader (Astro static + 1 Pages Function) |

### Adding a new tool later

1. Copy `apps/web` to `apps/<tool>`.
2. Edit `src/config/site.json` (`siteUrl`, footer `tools` list) and replace `src/config/tool.json` with the new tool's copy.
3. Keep `src/layouts/BaseLayout.astro`, `Header`, `Footer` and `src/styles/global.css` unchanged so every tool looks the same.
4. Create a new Cloudflare Pages project with Root directory `apps/<tool>` and attach the new subdomain.

## License

Copyright 2026 SaveFast.

This project is licensed under the [Apache License, Version 2.0](LICENSE).
