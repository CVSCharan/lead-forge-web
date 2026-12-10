import fs from "node:fs/promises";
import path from "node:path";

export interface EnvStatus {
  youtube: boolean;
  serpapi: boolean;
  apify: boolean;
  gemini: boolean;
  supabase: boolean;
  n8n: boolean;
  auth: boolean;
  turnstile?: boolean;
  telegram?: boolean;
}

export async function loadEngineDotEnv(): Promise<Record<string, string>> {
  const envPath = path.resolve(process.cwd(), "..", "lead-forge-engine", ".env");
  const parsed: Record<string, string> = {};
  try {
    const raw = await fs.readFile(envPath, "utf-8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key && val) parsed[key] = val;
    }
  } catch {
    // .env file is optional
  }
  return parsed;
}

export async function getEnvStatus(): Promise<EnvStatus> {
  const engineEnv = await loadEngineDotEnv();
  const has = (k: string) => Boolean(process.env[k]?.trim() || engineEnv[k]?.trim());
  return {
    youtube: has("YOUTUBE_API_KEY"),
    serpapi: has("SERPAPI_API_KEY"),
    apify: has("APIFY_API_TOKEN"),
    gemini: has("GEMINI_API_KEY"),
    supabase:
      has("SUPABASE_URL") &&
      (has("SUPABASE_PUBLISHABLE_KEY") ||
        has("SUPABASE_SECRET_KEY") ||
        has("SUPABASE_ANON_KEY") ||
        has("SUPABASE_SERVICE_ROLE_KEY")),
    n8n: has("N8N_BOOKING_WEBHOOK_URL") || has("N8N_PITCH_WEBHOOK_URL"),
    auth: has("ADMIN_EMAILS"),
    turnstile: has("TURNSTILE_SECRET_KEY") && has("NEXT_PUBLIC_TURNSTILE_SITE_KEY"),
    telegram: has("TELEGRAM_BOT_TOKEN") && has("TELEGRAM_CHAT_ID"),
  };
}
