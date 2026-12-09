# Context Retrieval — `lead-forge-web`

## Role in System
Next.js 15 App Router frontend serving:
1. **Scraper Console & CRM (`/`, `/leads/[id]`)** — Shared `AppShell` (`src/components/AppShell.tsx`) with collapsible sidebar, Top Navbar, customized `NicheProfile` configurator, Dry-Run/Live Discovery execution, paginated Leads Card Grid (`/api/leads`), Lead Detail inspector (`LeadDetailView.tsx`), Team & User Management (`TeamManagement.tsx`, `/api/users`), Run History, and CSV/JSON Export.
2. **Swappable Public Views (`/preview/[slug]`, `/client/[slug]`)** — Pitch and live client views backed by Supabase `BrandKit` / lead data (with local sample fallbacks) and n8n webhook integrations.

## Key Files
- `src/components/AppShell.tsx` — Unified collapsible sidebar (`w-60` <-> `w-[68px]`), mobile slide-over drawer, Top Navbar (`h-14`), global Light/Dark theme persistence, and `Sign Out` button.
- `src/components/ScraperConsole.tsx` — Scraper configurator, checkbox-free paginated Leads CRM (`PAGE_SIZE = 24`), Run History, Profile, and Settings views.
- `src/components/LeadDetailView.tsx` & `src/app/leads/[id]/page.tsx` — Lead detail page with in-page `Home > Leads > {name}` breadcrumb, Website Audit findings, extracted bio/videos, CRM editor, and **Send to n8n Pitch** (`/api/leads/pitch`).
- `src/components/TeamManagement.tsx` & `src/app/api/users/route.ts` — Admin-only CRUD for platform users via Supabase Auth Admin API + `user_profiles`.
- `src/lib/jwt.ts`, `src/lib/auth.ts`, `src/middleware.ts` — JWKS JWT verification (`jose`), automatic refresh token rotation (`/api/auth/refresh`), logout revocation (`/api/auth/logout`), and `admin` vs `demo` RBAC + PII masking.
- `src/lib/storage.ts` & `src/app/api/leads/route.ts` — Supabase REST (`queryLeads` server-side pagination/filtering + batch upsert) with local JSON fallback (`../lead-forge-engine/data/`).
- `prisma/schema.prisma`, `prisma.config.ts`, `prisma/seed.mjs` — Prisma v7 schema, migrations, and `user_profiles` seed.
- `next.config.ts` — Security headers (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`).

## Auth & Hosting Boundary
- **Public:** `/login`, `/forgot-password`, `/reset-password`, `/preview/[slug]`, `/client/[slug]`, `/api/booking`, `/api/claim`, `/api/auth/*`, `/api/health`, `/icon.svg`, `/manifest.webmanifest`, `/robots.txt`.
- **Protected (JWKS JWT + `ADMIN_EMAILS` / `user_profiles.role = 'admin'` or `DEMO_ENABLED=true`):** `/`, `/leads/[id]`, `/api/leads/*`, `/api/scrape`, `/api/users`, `/api/env-status`, `/api/profiles`, `/api/runs`.

## Run & Deploy
- Local dev / prod on macOS: `NODE_EXTRA_CA_CERTS=/etc/ssl/cert.pem PORT=3001 npm run start` (after `npm run build`).
- Recommended free commercial hosting: **Cloudflare Pages** (GitHub repo `CVSCharan/lead-forge-web`).
