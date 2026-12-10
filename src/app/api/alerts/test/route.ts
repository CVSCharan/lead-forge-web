import { NextResponse } from "next/server";
import { sendTelegramAlert } from "@/lib/alerts";
import { getCurrentRole, getCurrentSessionEmail } from "@/lib/auth";
import { loadEngineDotEnv } from "@/lib/env";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const role = await getCurrentRole();
  if (role !== "admin") {
    return NextResponse.json({ ok: false, error: "Forbidden: Admin role required." }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`alerts:test:${ip}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: `Too many requests. Try again in ${rl.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const engineEnv = await loadEngineDotEnv();
  const hasToken = Boolean((process.env.TELEGRAM_BOT_TOKEN || engineEnv.TELEGRAM_BOT_TOKEN)?.trim());
  const hasChatId = Boolean(
    (
      process.env.TELEGRAM_CHAT_IDS ||
      process.env.TELEGRAM_CHAT_ID ||
      engineEnv.TELEGRAM_CHAT_IDS ||
      engineEnv.TELEGRAM_CHAT_ID
    )?.trim()
  );

  if (!hasToken || !hasChatId) {
    return NextResponse.json(
      { ok: false, error: "TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID must be configured in environment variables." },
      { status: 400 }
    );
  }

  const actor = (await getCurrentSessionEmail()) || "admin";
  await sendTelegramAlert({
    title: "Test Alert",
    severity: "info",
    fields: { TriggeredBy: actor, Status: "Telegram integration verified" },
    actionPath: "/?tab=settings",
  });

  return NextResponse.json({ ok: true });
}
