import { NextResponse } from "next/server";
import { sendTelegramAlert } from "@/lib/alerts";
import { logAuditEvent } from "@/lib/audit";
import { isAuthorizedAdminEmail, isHttpsRequest, setAuthCookies, verifySupabaseJwt } from "@/lib/jwt";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifyTurnstileToken } from "@/lib/turnstile";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`login:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: `Too many login attempts. Try again in ${rl.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const body = (await req.json()) as { email?: string; password?: string; turnstileToken?: string };
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";

    if (!(await verifyTurnstileToken(body.turnstileToken, ip))) {
      return NextResponse.json({ ok: false, error: "Bot verification failed. Please retry." }, { status: 400 });
    }

    if (!email || !password) {
      return NextResponse.json({ ok: false, error: "Email and password are required." }, { status: 400 });
    }

    if (email === "demo@leadforge.local") {
      return NextResponse.json(
        { ok: false, error: "Use the 'Try Demo Account' button for demo access." },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.SUPABASE_URL?.trim();
    const publishableKey = (process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY)?.trim();

    if (!supabaseUrl || !publishableKey) {
      return NextResponse.json(
        { ok: false, error: "Supabase Auth is not configured in .env." },
        { status: 500 }
      );
    }

    const authRes = await fetch(`${supabaseUrl.replace(/\/$/, "")}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: {
        apikey: publishableKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });

    const data = (await authRes.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      error_description?: string;
      msg?: string;
    };
    if (!authRes.ok || !data.access_token) {
      await logAuditEvent({
        event: "auth.login_failed",
        actor: email,
        severity: "warn",
        summary: `Failed login attempt from ${ip}: ${data.error_description || data.msg || "Invalid credentials"}`,
      });
      return NextResponse.json(
        { ok: false, error: data.error_description || data.msg || "Invalid email or password." },
        { status: 401 }
      );
    }

    const verified = await verifySupabaseJwt(data.access_token);
    if (!verified) {
      return NextResponse.json({ ok: false, error: "JWT verification failed." }, { status: 401 });
    }

    if (!(await isAuthorizedAdminEmail(verified.email || email))) {
      await logAuditEvent({
        event: "auth.login_forbidden",
        actor: verified.email || email,
        severity: "warn",
        summary: `Unauthorized admin login attempt from ${ip}`,
      });
      return NextResponse.json({ ok: false, error: "Forbidden: email is not an authorized Admin." }, { status: 403 });
    }

    const adminEmail = verified.email || email;
    await Promise.all([
      logAuditEvent({
        event: "auth.login_success",
        actor: adminEmail,
        severity: "info",
        summary: `Admin signed in from ${ip}`,
      }),
      sendTelegramAlert({
        title: "Admin Login",
        severity: "info",
        fields: { User: adminEmail, IP: ip },
        actionPath: "/?tab=audit",
      }),
    ]);

    const res = NextResponse.json({ ok: true, role: "admin", email: adminEmail });
    setAuthCookies(res, {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresIn: data.expires_in ?? 3600,
      role: "admin",
      secure: isHttpsRequest(req),
    });
    return res;
  } catch {
    return NextResponse.json({ ok: false, error: "Authentication failed." }, { status: 500 });
  }
}
