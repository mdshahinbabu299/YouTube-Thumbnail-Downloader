# SaveFast monorepo

**Live demo:** [savefast.shahinlab.cv](https://savefast.shahinlab.cv)

Each SaveFast tool lives in its own app under `apps/` and deploys to its own subdomain.

| App | Domain | Notes |
| --- | --- | --- |
| `apps/web` | https://savefast.shahinlab.cv | YouTube Thumbnail Downloader (Astro static + 1 Pages Function) |

## Adding a new tool later

1. Copy `apps/web` to `apps/<tool>`.
2. Edit `src/config/site.json` (`siteUrl`, footer `tools` list) and replace `src/config/tool.json` with the new tool's copy.
3. Keep `src/layouts/BaseLayout.astro`, `Header`, `Footer` and `src/styles/global.css` unchanged so every tool looks the same.
4. Create a new Cloudflare Pages project with Root directory `apps/<tool>` and attach the new subdomain.

See `apps/web/README.md` for build, test and deploy steps.

## License

Copyright 2026 SaveFast.

This project is licensed under the [Apache License, Version 2.0](LICENSE).
