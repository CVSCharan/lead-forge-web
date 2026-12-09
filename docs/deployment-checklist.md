# Deployment Checklist — `lead-forge-web`

## 1. Create Your Admin Account (Supabase Auth)
1. Open **Supabase Dashboard -> Authentication -> Users -> Add User**.
2. Create your Admin account with email + password (auto-confirm enabled).
3. Set `ADMIN_EMAILS=your@email.com` in your `.env` (or hosting provider environment variables).
4. Run `npm run db:seed` inside `lead-forge-web/` to sync `user_profiles`.

## 2. Configure Cloudflare Turnstile (Bot Protection)
1. In **Cloudflare Dashboard -> Turnstile**, create a widget for your domain (and `localhost` for testing).
2. Set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` in your hosting environment variables.

## 3. Connect n8n AI Pitch Workflow (Optional)
1. Import `docs/lead-forge/n8n-pitch-workflow.json` into your n8n instance and attach your Gemini/OpenAI + Gmail/WhatsApp nodes.
2. Activate the workflow and set `N8N_PITCH_WEBHOOK_URL` (and `N8N_BOOKING_WEBHOOK_URL` if using public booking forms).

## 4. Deploy to Cloudflare Pages (Commercial Free Tier)
1. Connect GitHub repository `CVSCharan/lead-forge-web` in **Cloudflare Pages** (or Vercel).
2. Configure all variables from `.env.example`:
   - `DATABASE_URL`, `DIRECT_URL`
   - `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_JWKS_URL`
   - `ADMIN_EMAILS`, `DEMO_ENABLED=true`
   - `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`
   - `N8N_PITCH_WEBHOOK_URL`, `N8N_BOOKING_WEBHOOK_URL`
3. Verify `/api/health` returns `{"ok":true}` and `/login` signs in with your Admin credentials.
