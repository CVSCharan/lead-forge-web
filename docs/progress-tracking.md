# Progress Tracking — `lead-forge-web`

**Status:** Core Platform, Enriched CRM, JWKS Auth & Team Management Live
**Last Updated:** 2026-12-10

## Completed
- [x] Scaffold Next.js 15 App Router project (`lead-forge-web`) with Prisma v7 (`prisma/schema.prisma`, `prisma.config.ts`, `prisma/seed.mjs`) and security headers (`next.config.ts`)
- [x] Build unified `AppShell` (`AppShell.tsx`) with AI-chatbot-style collapsible sidebar, mobile drawer, Top Navbar, right-edge viewport scrollbar, and global Light/Dark theme
- [x] Build Scraper Console (`ScraperConsole.tsx`), checkbox-free paginated Leads Card Grid (`24/page`, sort, Filters dialog, CSV/JSON export), Run History, Profile, and 2-column Settings
- [x] Add server-side pagination/filtering in `/api/leads` (`queryLeads`) and batch Supabase enrichment sync in `storage.ts`
- [x] Build `/leads/[id]` (`LeadDetailView.tsx`) with in-page breadcrumbs, Website Audit findings, bio/top videos, CRM editor, and `/api/leads/pitch` n8n webhook trigger
- [x] Implement JWKS JWT verification (`jose`, `src/lib/jwt.ts`), refresh token rotation (`/api/auth/refresh`), logout revocation (`/api/auth/logout`), password recovery (`/forgot-password`, `/reset-password`), and `admin` vs `demo` RBAC
- [x] Build **Team & Users** management (`TeamManagement.tsx`, `/api/users`) synced with Supabase Auth Admin API + `user_profiles`
- [x] Add custom SVG `BrandLogo` / favicon (`icon.svg`), `manifest.webmanifest`, `robots.txt`, `/api/health`, and RBAC-aware `not-found.tsx`, `error.tsx`, `global-error.tsx`, `loading.tsx`
- [x] Verify `npm run build` (25 routes) and live UI/API flows in Chrome on `http://localhost:3001`
- [x] Add **Cloudflare Turnstile** bot protection (`TurnstileWidget.tsx`, `src/lib/turnstile.ts`) on `/login`, `/forgot-password`, and `/api/booking`

## Next / Pending
- [ ] Create real Admin user in Supabase Auth and set `ADMIN_EMAILS` in production `.env`
- [ ] Wire live `N8N_PITCH_WEBHOOK_URL` and `N8N_BOOKING_WEBHOOK_URL` workflows
- [ ] Deploy `lead-forge-web` to Cloudflare Pages / Vercel
