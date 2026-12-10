# Deployment Checklist — `lead-forge-web`

## 1. Create Your Admin Account (Supabase Auth)
1. Open **Supabase Dashboard -> Authentication -> Users -> Add User**.
2. Create your Admin account with email + password (auto-confirm enabled).
3. Set `ADMIN_EMAILS=your@email.com` in your `.env` (or hosting provider environment variables).
4. Run `npm run db:seed` inside `lead-forge-web/` to sync `user_profiles`.

## 2. Configure Cloudflare Turnstile (Bot Protection)
1. In **Cloudflare Dashboard -> Turnstile**, create a widget for your domain (and `localhost` for testing).
2. Set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` in your hosting environment variables.

## 3. Deploy `n8n` + `lead-forge-engine` (Oracle Cloud Always Free \$0/yr or Local)
1. On an Oracle Cloud Always Free `VM.Standard.A1.Flex` VM (≤ 4 OCPUs / 24 GB RAM, ≤ 200 GB storage, ports `80`/`443` open):
   ```bash
   git clone https://github.com/CVSCharan/lead-forge-engine.git && cd lead-forge-engine
   cp .env.example .env
   # Set YOUTUBE_API_KEY, SUPABASE_URL, SUPABASE_SECRET_KEY, N8N_DOMAIN, WORKER_SHARED_SECRET
   docker compose up -d --build
   ```
2. Open `https://<N8N_DOMAIN>`, import `docs/lead-forge/n8n-scrape-workflow.json` and `docs/lead-forge/n8n-pitch-workflow.json`, and toggle both **Active**.

## 4. Deploy `lead-forge-web` to Vercel (Hobby Free Tier)
1. Connect GitHub repository `CVSCharan/lead-forge-web` in **Vercel** (`Framework: Next.js`, `Root Directory: ./`).
2. Add Environment Variables in **Vercel Project Settings → Environment Variables**:
   - **Database & Supabase:** `DATABASE_URL` *(real Supabase Transaction Pooler region, not `[REGION]`)*, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_JWKS_URL`
   - **Auth & RBAC:** `ADMIN_EMAILS`, `DEMO_ENABLED=true`
   - **Webhooks & Alerts (Optional):** `N8N_SCRAPE_WEBHOOK_URL`, `N8N_PITCH_WEBHOOK_URL`, `N8N_BOOKING_WEBHOOK_URL`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`
   - **Bot Protection (Optional):** `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`
3. In **Supabase Dashboard → Authentication → URL Configuration**, add `https://<your-vercel-domain>/reset-password` to **Redirect URLs**.
4. Verify `/api/health` returns `{"ok":true}` and `/login` signs in with your Admin credentials.
