import { NextResponse } from "next/server";
import { sendTelegramAlert } from "@/lib/alerts";
import { logAuditEvent } from "@/lib/audit";
import { validatePasswordStrength } from "@/lib/password";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`reset:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: `Too many requests. Try again in ${rl.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const body = (await req.json()) as { access_token?: string; password?: string };
    if (!body.access_token || !body.password) {
      return NextResponse.json(
        { ok: false, error: "Valid recovery token and strong password required." },
        { status: 400 }
      );
    }
    const pwCheck = validatePasswordStrength(body.password);
    if (!pwCheck.valid) {
      return NextResponse.json({ ok: false, error: pwCheck.error || "Weak password." }, { status: 400 });
    }

    const supabaseUrl = process.env.SUPABASE_URL?.trim();
    const publishableKey = (process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY)?.trim();
    if (!supabaseUrl || !publishableKey) {
      return NextResponse.json({ ok: false, error: "Supabase Auth is not configured." }, { status: 500 });
    }

    const updateRes = await fetch(`${supabaseUrl.replace(/\/$/, "")}/auth/v1/user`, {
      method: "PUT",
      headers: {
        apikey: publishableKey,
        Authorization: `Bearer ${body.access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ password: body.password }),
    });

    if (!updateRes.ok) {
      const err = (await updateRes.json().catch(() => ({}))) as { msg?: string };
      return NextResponse.json({ ok: false, error: err.msg || "Could not update password." }, { status: 400 });
    }

    await Promise.all([
      logAuditEvent({
        event: "auth.password_reset",
        actor: ip,
        severity: "info",
        summary: `Password updated via recovery link from ${ip}`,
      }),
      sendTelegramAlert({
        title: "Password Reset Completed",
        severity: "warn",
        fields: { IP: ip },
        actionPath: "/?tab=audit",
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Failed to reset password." }, { status: 500 });
  }
}
