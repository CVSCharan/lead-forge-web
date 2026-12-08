# Context Retrieval — `lead-forge-web`

## Role in System
Next.js App Router frontend serving:
1. **Scraper Console (`/`)** — Customized scraping configurator (`NicheProfile` presets, keywords, hashtags, platform toggles, caps, 100-pt rubric validator, Dry-Run & Live Discovery execution, and Scraped Leads table).
2. **Swappable Views (`/preview/[slug]`, `/client/[slug]`)** — Pitch and live client views backed by Supabase `BrandKit` / lead data (with local sample fallbacks) and n8n webhook integrations.

## Key Files
- `src/app/page.tsx` & `src/components/ScraperConsole.tsx` — Scraper Console UI loading presets from `../docs/lead-forge/schemas/examples/` and leads from `../lead-forge-engine/leads.csv`.
- `src/app/api/profiles/route.ts`, `src/app/api/leads/route.ts`, `src/app/api/scrape/route.ts` — Local API endpoints executing `../lead-forge-engine/run_discovery.py`.
- `src/app/preview/[slug]/page.tsx` & `src/app/client/[slug]/page.tsx` — Pitch and live client routes sharing `src/components/LeadSiteView.tsx`.
- `src/lib/brandkits.ts` — `BrandKit` interface (`past_venues`, `testimonials`, etc.), Supabase REST fetch (`SUPABASE_URL` + `SUPABASE_ANON_KEY`), and 3 sample presets.
- `src/components/BookingForm.tsx` & `src/app/api/booking/route.ts` — Client-generated `submission_id` UUID + optional `N8N_BOOKING_WEBHOOK_URL` forwarding.
- `src/components/ClaimSiteButton.tsx` & `src/app/api/claim/route.ts` — "Claim this site" verification modal.
- `next.config.ts` — Security headers (`X-Robots-Tag: noindex, nofollow`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`).

## Auth & Hosting Boundary
- **Public:** `/preview/[slug]`, `/client/[slug]`, `/api/booking`, `/api/claim`, `/login`, `/auth/callback`.
- **Protected (Supabase Auth + `ADMIN_EMAILS` in `middleware.ts`):** `/`, `/api/scrape`, `/api/leads`, `/api/profiles`.
- **Execution Mode:** Local dev shells out to `../lead-forge-engine/run_discovery.py`; hosted mode triggers an authenticated n8n/GitHub Actions runner and reads from Supabase.

## Run & Deploy
- Local dev: `npm run dev` (or `npm run build && npm run start`).
- Recommended free commercial hosting: **Cloudflare Pages** (GitHub repo `lead-forge-web`).
