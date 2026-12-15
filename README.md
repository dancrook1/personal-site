# personal-site

Next.js 16 portfolio, deployed to Cloudflare Workers with [OpenNext](https://opennext.js.org/cloudflare).

## Scripts

| Command       | What it does                                                                 |
| ------------- | ---------------------------------------------------------------------------- |
| `pnpm dev`    | Next dev server on http://localhost:3000, for editing.                       |
| `pnpm start`  | Builds for Cloudflare and serves it locally in workerd via Wrangler (http://localhost:8787). Same runtime as the deployed site. |
| `pnpm deploy` | Builds for Cloudflare and deploys the `personal-site-dev` Worker.            |

Run `pnpm wrangler login` once before the first deploy.

## Cloudflare config

- `wrangler.jsonc` names the Worker and binds static assets and Cloudflare Images (used by `next/image`).
- `open-next.config.ts` serves prerendered pages from static assets. Every route is static today. If a page needs revalidation or `"use cache"`, switch to the R2 incremental cache.
