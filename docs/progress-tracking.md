# Progress Tracking — `lead-forge-web`

**Status:** Core Platform, Executive Dashboard, Global State & Auth Live
**Last Updated:** 2026-12-24

## Completed
- [x] Scaffold Next.js 15 App Router project (`lead-forge-web`) with Prisma v7 (`prisma/schema.prisma`, `prisma.config.ts`, `prisma/seed.mjs`) and security headers (`next.config.ts`)
- [x] Build unified `AppShell` (`AppShell.tsx`) + `WorkspaceProvider` (`WorkspaceProvider.tsx`) global React Context for theme, collapsible sidebar, `>` / `v` **Scraper** platform accordion, sidebar badge counts, and persisted Leads filters
- [x] Build executive **Dashboard** (`DashboardView.tsx`) as default landing page after login
- [x] Build **Scraper** (`ScraperConsole.tsx` with focused `YouTube`, `Google Search`, `Instagram`, `Google Maps` views), checkbox-free paginated Leads Card Grid (`24/page`, sort, Filters dialog, CSV/JSON export), DB-backed **Previous Searches**, Profile, and 2-column Settings
- [x] Add server-side pagination/filtering in `/api/leads` (`queryLeads`) and batch Supabase enrichment sync in `storage.ts`
- [x] Build `/leads/[id]` (`LeadDetailView.tsx`) with in-page breadcrumbs, Website Audit findings, bio/top videos, CRM editor, and `/api/leads/pitch` n8n webhook trigger
- [x] Implement JWKS JWT verification (`jose`, `src/lib/jwt.ts`), refresh token rotation (`/api/auth/refresh`), logout revocation (`/api/auth/logout`), password recovery (`/forgot-password`, `/reset-password`), `admin` vs `demo` RBAC, and seeded `admin@lead-forge.in`
- [x] Build **Team & Users** management (`TeamManagement.tsx`, `/api/users`) synced with Supabase Auth Admin API + `user_profiles`
- [x] Add **Cloudflare Turnstile** (`TurnstileWidget.tsx`, `src/lib/turnstile.ts`), custom SVG `BrandLogo` / favicon (`icon.svg`), `manifest.webmanifest`, `robots.txt`, `/api/health`, and RBAC-aware `not-found.tsx` / `error.tsx`
- [x] Add Vercel-ready build/postinstall scripts (`rm -rf .next && next build`, `prisma generate`) and hosted `/api/scrape` fallback
- [x] Full-stack audit passed: `tsc --noEmit` (0 errors), `npm run build` (25 routes), and live Admin/Demo RBAC smoke tests on `http://127.0.0.1:3001`

- [x] Fix `prisma/seed.mjs` IPv4 Supabase REST fallback (`npm run db:seed` verified) and add `node --test` unit tests (`npm test`)
- [x] Wire global Audit Logs (`src/lib/audit.ts`, `/api/audit-logs`, `AuditLogsView.tsx`), Telegram ops alerts (`src/lib/alerts.ts`), modal-based **Profile** & **Settings** (`ProfileAndSettings.tsx`), and nested lead error boundary (`src/app/leads/[id]/error.tsx`)
- [x] Harden user & auth security (`src/lib/password.ts`, `tests/password.test.mjs`, Admin password re-verification on `/api/users`, rate limiting + password strength on `/api/auth/reset`, `TeamManagement.tsx`, `reset-password/page.tsx`)
- [x] Rename `Previous Searches` → `History` with Run Cards + Details Modal (`HistoryView.tsx`) and add Pitch Payload Preview Modal in `LeadDetailView.tsx`
- [x] Make `src/lib/audit.ts` Vercel-ready (Supabase REST `audit_logs` + `/tmp` fallback), add `AuditLog` to `prisma/schema.prisma`, add `vercel.json`, and update `README.md` + `docs/context-retrieval.md` for Vercel split deployment
- [x] Redesign `BrandLogo.tsx` & `icon.svg` favicon (obsidian prism + star spark) and add layout-matched `Skeleton` loaders (`src/components/ui/skeleton.tsx`, `app/loading.tsx`, `app/leads/[id]/loading.tsx`, `TeamManagement.tsx`, `AuditLogsView.tsx`)
- [x] Upgrade Telegram alerts to HTML templates with multi-recipient support + `Send Test Alert` (`/api/alerts/test`), and build **Export Studio Modal** (`ExportDialog.tsx`, `src/lib/export.ts`) with presets, column toggles, live preview, clipboard copy, formula-injection guard, and audit logging
- [x] Add navbar **AlertsBell** notification modal (`AlertsBell.tsx`), log Telegram alert deliveries (`alert.telegram_sent` / `alert.telegram_failed`) in `src/lib/alerts.ts`, add `Telegram Alerts Only` quick filter to `AuditLogsView.tsx`, and harden `320px+` mobile responsiveness & fluid typography (`globals.css`, `login/page.tsx`, `forgot-password/page.tsx`, `reset-password/page.tsx`)
- [x] Deploy `lead-forge-web` to Vercel Production (`https://lead-forge.charan-cvs.dev`) with Cloudflare Turnstile, Supabase REST + Auth, and multi-recipient Telegram alerts live

## Next / Pending
- [ ] Host `lead-forge-engine` + `n8n` worker on an external VM/VPS and set `N8N_SCRAPE_WEBHOOK_URL` / `N8N_PITCH_WEBHOOK_URL` in Vercel env vars for cloud-triggered scraping & outreach

## Done
- [x] Build Python execution adapters for `Google Search (SerpApi)`, `Instagram (Apify)`, and `Google Maps` in `lead-forge-engine/adapters.py`

## 2026-12-24 — Async Scrape Contract + Idempotency + Merge-Gate Fixes
- [x] `ScraperConsole.tsx` now treats `202 { run_id }` as Queued/Running and polls `/api/runs` + `/api/leads` every 3s until the run row reaches `completed`/`failed` (with a 5-minute cap and dry-run handling)
- [x] `ScrapeRun.status` type widened to `running | completed | failed`
- [x] Added `N8N_WEBHOOK_SECRET` to `.env.example`; updated `docs/deployment-checklist.md` with webhook/secret/workflow-import steps
- [x] Verified on PR branch `fix/production-auth-boundary`: `npm test` (7/7), `npx tsc --noEmit` (0 errors), `npm run build` (clean)
