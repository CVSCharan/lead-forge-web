# Progress Tracking — `lead-forge-web`

**Status:** Scraper Console & Swappable Views Built and Verified
**Last Updated:** 2026-12-08

## Completed
- [x] Scaffold Next.js 15 App Router project (`lead-forge-web`) with `.gitignore`, `README.md`, `AGENTS.md`, and security headers
- [x] Build Scraper Console at `/` (`ScraperConsole.tsx`, `/api/profiles`, `/api/leads`, `/api/scrape`, `/api/runs`) with customized scraping options, Light/Dark mode, Run History, From/To date & standard filters, and CSV/JSON Export
- [x] Add Prisma schema (`prisma/schema.prisma`) and `admin` / `demo` RBAC (`auth.ts`, `middleware.ts`, PII masking, `/login`)
- [x] Run live YouTube discovery batch (`music-bands-hyderabad`: `193` unique leads, `68` reachable, `901u` quota)
- [x] Implement `/preview/[slug]` and `/client/[slug]` sharing `LeadSiteView.tsx` with 3 theme presets (`dark_stage`, `minimal_editorial`, `vibrant_studio`), `past_venues`, and `testimonials`
- [x] Implement `BookingForm` (`/api/booking`) and `ClaimSiteButton` (`/api/claim`)
- [x] Verify `npm run build` and live rendering in Chrome

## Next / Pending
- [ ] **UI/UX Redesign (Console):** Sidebar rail + command header + split workspace + slide-over Lead Inspector Sheet (edit testimonials/venues/theme per lead)
- [ ] **Theme Differentiation:** Distinct layouts & visual craft for `dark_stage` (concert poster + hero video), `minimal_editorial` (warm ivory magazine + hairline rules), and `vibrant_studio` (mesh gradient + bold cards)
- [ ] **Authentication:** Add `/login`, `/auth/callback`, and `middleware.ts` (Supabase Auth + `ADMIN_EMAILS` allowlist) protecting `/` and admin `/api/*` while keeping `/preview/[slug]` and `/client/[slug]` public
- [ ] Install `httpx` in `lead-forge-engine/.venv` and run live discovery from the Scraper Console
- [ ] Connect live Supabase `leads` and `brand_kits` tables (`SUPABASE_URL`, `SUPABASE_ANON_KEY`)
- [ ] Add Cloudflare Turnstile widget to `BookingForm` and wire `N8N_BOOKING_WEBHOOK_URL`
- [ ] Implement real SHA-256 `claim_tokens` persistence and email verification in `/api/claim`
- [ ] Deploy `lead-forge-web` to Cloudflare Pages
