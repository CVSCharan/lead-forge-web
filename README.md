# `lead-forge-web`

Next.js 15 App Router frontend for **Lead Forge** — includes the **Scraper Console & Leads CRM** (`/`), **Lead Detail Inspector** (`/leads/[id]`), **Team & User Management**, **JWKS JWT + Refresh Token Auth**, and swappable prospect/client views (`/preview/[slug]`, `/client/[slug]`).

## Routes
- `/` — **Workspace Console:** Unified `AppShell` with collapsible AI-chatbot-style sidebar (`Pipeline`: Scraper, Leads, History; `Workspace`: Team, Profile, Settings) and Top Navbar. Supports `?tab=scraper|leads|history|users|profile|settings`.
- `/leads/[id]` — **Lead Detail Page:** Full contact & online presence links, Website Audit findings, extracted bio & top videos, conversion status/notes/client deliverables editor, and **Send to n8n Pitch** trigger.
- `/login`, `/forgot-password`, `/reset-password` — **Auth Flows:** Supabase Password + JWKS JWT (`jose`) + Refresh Token rotation (`httpOnly` cookies), Demo read-only mode, and password recovery.
- `/preview/[slug]` & `/client/[slug]` — **Swappable Views** (`noindex, nofollow` on preview) backed by Supabase `BrandKit` data (with sample fallback), booking form, and claim flow.
- `/api/health`, `/icon.svg`, `/manifest.webmanifest`, `/robots.txt`, `/not-found` — Production healthcheck, custom SVG brand mark/favicon, PWA manifest, robots policy, and RBAC-aware 404/error boundaries.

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

## Deployment
- Recommended free commercial hosting: **Cloudflare Pages** (connect `CVSCharan/lead-forge-web`, set `ADMIN_EMAILS`, Supabase keys, and `N8N_PITCH_WEBHOOK_URL`).

## Docs
- [AGENTS.md](./AGENTS.md)
- [docs/context-retrieval.md](./docs/context-retrieval.md)
- [docs/progress-tracking.md](./docs/progress-tracking.md)
