# `lead-forge-web`

Next.js App Router frontend for **Lead Forge** — includes the **Scraper Console** (`/`) and swappable prospect/client views (`/preview/[slug]`, `/client/[slug]`).

## Routes
- `/` — **Scraper Console:** Load `NicheProfile` presets, customize keywords/hashtags/platforms/caps/rubric weights, run Dry-Run or Live Discovery via `lead-forge-engine`, and inspect scraped leads.
- `/preview/[slug]` — **Pitch View** (`noindex, nofollow`) with theme presets (`dark_stage`, `minimal_editorial`, `vibrant_studio`), YouTube embeds, past venues, testimonials, booking form, and "Claim this site".
- `/client/[slug]` — **Live Client View** (same DB-backed template without the unclaimed preview banner).

## Local Development
```zsh
npm install
npm run dev
# or production build:
npm run build && npm run start
```

## Deployment
- Recommended free commercial hosting: **Cloudflare Pages** (connect this repo, Next.js preset).

## Docs
- [docs/context-retrieval.md](./docs/context-retrieval.md)
- [docs/progress-tracking.md](./docs/progress-tracking.md)
