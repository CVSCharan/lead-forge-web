import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";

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
    });

    const data = (await authRes.json()) as { access_token?: string; error_description?: string; msg?: string };
    if (!authRes.ok || !data.access_token) {
      return NextResponse.json(
        { ok: false, error: data.error_description || data.msg || "Invalid email or password." },
        { status: 401 }
      );
    }

    const adminEmails = (process.env.ADMIN_EMAILS || "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);

    if (adminEmails.length > 0 && !adminEmails.includes(email)) {
      return NextResponse.json({ ok: false, error: "Forbidden: email not in ADMIN_EMAILS." }, { status: 403 });
    }

    const res = NextResponse.json({ ok: true, role: "admin" });
    res.cookies.set("sb-leadforge-auth-token", data.access_token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    res.cookies.set("lf_role", "admin", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ ok: false, error: "Authentication failed." }, { status: 500 });
  }
}
