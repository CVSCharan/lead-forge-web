import { NextResponse } from "next/server";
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
      return NextResponse.json({ ok: false, error: "Forbidden: email is not an authorized Admin." }, { status: 403 });
    }

    const res = NextResponse.json({ ok: true, role: "admin", email: verified.email || email });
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
