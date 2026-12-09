# Agent Instructions — `lead-forge-web`

## Context & Progress
- Read [docs/context-retrieval.md](./docs/context-retrieval.md) and [docs/progress-tracking.md](./docs/progress-tracking.md) before making changes.
- Remember: **the database/engine is the product; this frontend is a swappable view layer.**

## Rules
1. Keep `/` (`src/components/ScraperConsole.tsx`) and `/leads/[id]` (`src/components/LeadDetailView.tsx`) wrapped in the shared `AppShell` (`src/components/AppShell.tsx`) with collapsible sidebar, top navbar, and global Light/Dark theme.
2. Keep all UI controls built with `shadcn/ui` components (`src/components/ui/*`) — no raw `<select>`, `<input type="checkbox">`, or unstyled `<button>` elements.
3. Enforce RBAC (`admin` vs `demo`) and JWKS JWT verification (`src/lib/jwt.ts`, `src/lib/auth.ts`, `src/middleware.ts`) across all protected pages and `/api/*` routes.
4. Keep `/preview/[slug]` (`noindex, nofollow`) and `/client/[slug]` public and reading from `src/lib/brandkits.ts`.
5. Run `npm run build` after edits to verify TypeScript and Next.js route compilation, and update [docs/progress-tracking.md](./docs/progress-tracking.md).
