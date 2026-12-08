# Agent Instructions — `lead-forge-web`

## Context & Progress
- Read [docs/context-retrieval.md](./docs/context-retrieval.md) and [docs/progress-tracking.md](./docs/progress-tracking.md) before making changes.
- Remember: **the database/engine is the product; this frontend is a swappable view layer.**

## Rules
1. Keep `/` as the **Scraper Console** (`src/components/ScraperConsole.tsx`) wired to `../lead-forge-engine/run_discovery.py` and `../docs/lead-forge/schemas/examples/`.
2. Keep `/preview/[slug]` (`noindex, nofollow`) as the pitch view and `/client/[slug]` as the live client view reading from `src/lib/brandkits.ts` (Supabase with sample fallback).
3. Run `npm run build` after edits to verify TypeScript and Next.js route compilation.
4. Update [docs/progress-tracking.md](./docs/progress-tracking.md) after completing features.
