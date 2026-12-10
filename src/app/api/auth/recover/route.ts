import { NextResponse } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { isValidEmail } from "@/lib/password";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifyTurnstileToken } from "@/lib/turnstile";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`recover:${ip}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: `Too many requests. Try again in ${rl.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const body = (await req.json()) as { email?: string; turnstileToken?: string };
    const email = (body.email || "").trim().toLowerCase();

    if (!(await verifyTurnstileToken(body.turnstileToken, ip))) {
      return NextResponse.json({ ok: false, error: "Bot verification failed. Please retry." }, { status: 400 });
    }
    if (!isValidEmail(email)) {
      return NextResponse.json({ ok: false, error: "A valid email address is required." }, { status: 400 });
    }
    if (email === "demo@leadforge.local" || email.startsWith("demo@")) {
      return NextResponse.json(
        { ok: false, error: "Password reset is disabled for demo accounts." },
        { status: 403 }
      );
    }

    const supabaseUrl = process.env.SUPABASE_URL?.trim();
    const publishableKey = (process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY)?.trim();
    if (!supabaseUrl || !publishableKey) {
      return NextResponse.json({ ok: false, error: "Supabase Auth is not configured." }, { status: 500 });
    }

    const origin = req.headers.get("origin") || "http://localhost:3001";
    const recoverRes = await fetch(
      `${supabaseUrl.replace(/\/$/, "")}/auth/v1/recover?redirect_to=${encodeURIComponent(`${origin}/reset-password`)}`,
      {
        method: "POST",
        headers: {
          apikey: publishableKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      }
    );

    if (!recoverRes.ok) {
      const err = (await recoverRes.json().catch(() => ({}))) as { msg?: string };
      return NextResponse.json({ ok: false, error: err.msg || "Could not send reset email." }, { status: 400 });
    }

    await logAuditEvent({
      event: "auth.recovery_requested",
      actor: email,
      severity: "info",
      summary: `Password recovery link requested from ${ip}`,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Failed to process recovery request." }, { status: 500 });
  }
}
