# Context Retrieval — `lead-forge-web`

## Role in System
Next.js 15 App Router frontend serving:
1. **Executive Dashboard & Scraper CRM (`/`, `/leads/[id]`)** — Shared `AppShell` (`src/components/AppShell.tsx`) + `WorkspaceProvider` global context (`src/components/WorkspaceProvider.tsx`) with collapsible sidebar, `>` / `v` **Scraper** platform accordion (`YouTube`, `Google Search`, `Instagram`, `Google Maps`), Top Navbar, `DashboardView`, `HistoryView` (Run Cards + Details Modal), paginated Leads Card Grid (`/api/leads`), Lead Detail inspector (`LeadDetailView.tsx` + `src/app/leads/[id]/error.tsx`), `TeamManagement` (with Admin password re-auth), `AuditLogsView` (`/api/audit-logs`), and modal-based `ProfileView` & `SettingsView` (`ProfileAndSettings.tsx`).
2. **Swappable Public Views (`/preview/[slug]`, `/client/[slug]`)** — Pitch and live client views backed by Supabase `BrandKit` / lead data (with local sample fallbacks) and n8n webhook integrations.

## Key Files
- `src/components/WorkspaceProvider.tsx` & `src/app/layout.tsx` — Global React Context (`isDark`, `sidebarCollapsed`, `scraperMenuOpen`, sidebar `counts`, and persisted `leadsFilters` across `/` and `/leads/[id]`).
- `src/components/AppShell.tsx` — Unified collapsible sidebar (`w-60` <-> `w-[68px]`), mobile slide-over drawer, `Scraper` sub-navigation accordion, Top Navbar (`h-14`), and `Sign Out` action.
- `src/components/DashboardView.tsx` — Default landing overview after login (KPI cards, Top Qualified Leads, Outreach Pipeline funnel, Recent Runs).
- `src/components/ScraperConsole.tsx` — Focused platform configurator, checkbox-free paginated Leads CRM (`24/page`), DB-backed `Previous Searches`, Profile, and 2-column Settings.
- `src/components/LeadDetailView.tsx` & `src/app/leads/[id]/page.tsx` — Lead detail page with in-page `Home > Leads > {name}` breadcrumb, Website Audit findings, extracted bio/videos, CRM editor, and **Send to n8n Pitch** (`/api/leads/pitch`).
- `src/components/TeamManagement.tsx` & `src/app/api/users/route.ts` — Admin-only CRUD for platform users via Supabase Auth Admin API + `user_profiles`.
- `src/lib/jwt.ts`, `src/lib/auth.ts`, `src/middleware.ts` — JWKS JWT verification (`jose`), automatic refresh token rotation (`/api/auth/refresh`), logout revocation (`/api/auth/logout`), and `admin` vs `demo` RBAC + PII masking.
- `src/lib/turnstile.ts` & `src/components/TurnstileWidget.tsx` — Cloudflare Turnstile verification on `/login`, `/forgot-password`, and `/api/booking`.
- `src/lib/storage.ts`, `src/app/api/leads/route.ts`, `src/app/api/profiles/route.ts`, `src/app/api/scrape/route.ts` — Supabase REST (`queryLeads` pagination + batch upsert), DB-derived `Previous Searches` profiles, and hosted `N8N_SCRAPE_WEBHOOK_URL` fallback.
- `prisma/schema.prisma`, `prisma.config.ts`, `prisma/seed.mjs` — Prisma v7 schema, migrations, and `user_profiles` seed.
- `src/lib/audit.ts`, `src/lib/alerts.ts`, `src/app/api/audit-logs/route.ts`, `src/components/AuditLogsView.tsx` — Workspace audit trail (Supabase REST `audit_logs` with local/`/tmp` fallback) + optional Telegram ops alerts.
- `src/lib/password.ts` — Shared strong-password and email validation rules enforced on `/api/users` and `/api/auth/reset`.
- `vercel.json` — Vercel Next.js deployment configuration (paired with `postinstall: prisma generate`).

## Auth & Hosting Boundary
- **Public:** `/login`, `/forgot-password`, `/reset-password`, `/preview/[slug]`, `/client/[slug]`, `/api/booking`, `/api/claim`, `/api/auth/*`, `/api/health`, `/icon.svg`, `/manifest.webmanifest`, `/robots.txt`.
- **Protected (JWKS JWT + `ADMIN_EMAILS` / `user_profiles.role = 'admin'` or `DEMO_ENABLED=true`):** `/`, `/leads/[id]`, `/api/leads/*`, `/api/scrape`, `/api/users`, `/api/env-status`, `/api/profiles`, `/api/runs`.

## Run & Deploy
- Local dev / prod on macOS: `npm run build && NODE_EXTRA_CA_CERTS=/etc/ssl/cert.pem PORT=3001 npm run start`.
- Vercel / Cloudflare Pages ready (`build`: `rm -rf .next && next build`, `postinstall`: `prisma generate`). See [deployment-checklist.md](./deployment-checklist.md).

## Recommended Production Stack (Split Architecture)
| Component | Recommended Host | Cost | Notes |
| :--- | :--- | :--- | :--- |
| **`lead-forge-web`** | **Vercel Hobby** | **\$0/mo** | Next.js 15 app (`vercel.json` + `postinstall: prisma generate`). Add env vars in Vercel Project Settings. |
| **Postgres & Auth** | **Supabase** | **\$0/mo** | Shared DB (`leads`, `scrape_runs`, `user_profiles`, `audit_logs`) + JWKS JWT Auth. Add `https://<vercel-domain>/reset-password` to Redirect URLs. |
| **`n8n` + `lead-forge-engine`** | **Oracle Cloud Always Free ARM VM** *(or **Hetzner CX22 / Railway**)* | **\$0/mo** *(or ~\$4–\$5/mo)* | Co-host `n8n` + Python `lead-forge-engine` in Docker Compose with Caddy HTTPS. Vercel calls `N8N_SCRAPE_WEBHOOK_URL` and `N8N_PITCH_WEBHOOK_URL`. |
