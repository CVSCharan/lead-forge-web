# `lead-forge-web`

Next.js 15 App Router frontend for **Lead Forge** — includes the **Scraper Console & Leads CRM** (`/`), **Lead Detail Inspector** (`/leads/[id]`), **Team & User Management**, **JWKS JWT + Refresh Token Auth**, and swappable prospect/client views (`/preview/[slug]`, `/client/[slug]`).

## Routes
- `/` — **Workspace Console:** Unified `AppShell` with collapsible sidebar (`Pipeline`: Dashboard, Scraper, Leads, History; `Workspace`: Team, Audit Logs, Profile, Settings) and Top Navbar. Supports `?tab=dashboard|scraper|leads|history|users|audit|profile|settings`.
- `/leads/[id]` — **Lead Detail Page:** Full contact & online presence links, Website Audit findings, extracted bio & top videos, conversion status/notes/client deliverables editor, **Send to n8n Pitch** preview modal, and nested error boundary.
- `/login`, `/forgot-password`, `/reset-password` — **Auth Flows:** Supabase Password + JWKS JWT (`jose`) + Refresh Token rotation (`httpOnly` cookies), Demo read-only mode, and password recovery with strength policy.
- `/preview/[slug]` & `/client/[slug]` — **Swappable Views** (`noindex, nofollow` on preview) backed by Supabase `BrandKit` data (with sample fallback), booking form, and claim flow.
- `/api/health`, `/api/audit-logs`, `/icon.svg`, `/manifest.webmanifest`, `/robots.txt`, `/not-found` — Production healthcheck, Admin-only audit trail + Telegram ops alerts, custom SVG brand mark/favicon, PWA manifest, robots policy, and RBAC-aware 404/error boundaries.

## Local Development
**macOS / Linux (`zsh`/`bash`):**
```zsh
cp .env.example .env
npm install
# On macOS, pass system CA certs so Node.js TLS connects cleanly to Supabase:
NODE_EXTRA_CA_CERTS=/etc/ssl/cert.pem npm run dev
# or production build:
npm run build && NODE_EXTRA_CA_CERTS=/etc/ssl/cert.pem PORT=3001 npm run start
```

**Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

## Database & Seeding (Prisma v7 + Supabase Postgres)
```zsh
npm run db:generate
npm run db:deploy
npm run db:seed
```

## Deployment (Vercel Split Architecture)
- **`lead-forge-web` → Deploy on Vercel:** Connect `CVSCharan/lead-forge-web` (`Framework: Next.js`, `Root Directory: ./`). Add your `.env` variables in **Vercel Project Settings → Environment Variables** (`SUPABASE_*`, `ADMIN_EMAILS`, pooled `DATABASE_URL` with your real region, `DIRECT_URL`, plus optional `N8N_*_WEBHOOK_URL`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `TURNSTILE_*`).
- **`lead-forge-engine` → Keep off Vercel:** Python scraping batches run locally or on a dedicated worker/VPS and sync to the shared Supabase Postgres DB. When hosted on Vercel, `/api/scrape` automatically dispatches jobs to `N8N_SCRAPE_WEBHOOK_URL`.
- **Supabase Redirect URL:** Add `https://<your-vercel-domain>/reset-password` in **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs**.

## Docs
- [AGENTS.md](./AGENTS.md)
- [docs/context-retrieval.md](./docs/context-retrieval.md)
- [docs/progress-tracking.md](./docs/progress-tracking.md)
