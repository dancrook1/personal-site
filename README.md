# personal-site

Next.js 16 portfolio, deployed to Cloudflare Workers with [OpenNext](https://opennext.js.org/cloudflare).

## Scripts

| Command       | What it does                                                                 |
| ------------- | ---------------------------------------------------------------------------- |
| `pnpm dev`    | Next dev server on http://localhost:3000, for editing.                       |
| `pnpm start`  | Builds for Cloudflare and serves it locally in workerd via Wrangler (http://localhost:8787). Same runtime as the deployed site. |
| `pnpm deploy` | Builds for Cloudflare and deploys the `personal-site-dev` Worker to https://dancrook.dev. |
| `pnpm cf-typegen` | Regenerates `cloudflare-env.d.ts` from `wrangler.jsonc`. Run it after changing bindings or vars. |

Run `pnpm wrangler login` once before the first deploy.

## Cloudflare config

- `wrangler.jsonc` names the Worker and binds static assets and Cloudflare Images (used by `next/image`).
- `wrangler.jsonc` also binds `CONTACT_EMAIL`, which the contact form sends through. See below.
- `open-next.config.ts` serves prerendered pages from static assets. Every route is static today. If a page needs revalidation or `"use cache"`, switch to the R2 incremental cache.

## Contact form email

The form posts to a server action (`src/lib/send-contact.ts`) that sends through Cloudflare Email Routing's `send_email` binding. Before it works in production:

1. Enable Email Routing on the domain in `CONTACT_FROM`.
2. Add and verify `CONTACT_TO` as a destination address in Email Routing.
3. Set both addresses in `wrangler.jsonc`, and keep the binding's `destination_address` equal to `CONTACT_TO`.

Locally the binding sends nothing. `pnpm dev` and `pnpm start` write each message to `.wrangler/tmp/email/` instead.
