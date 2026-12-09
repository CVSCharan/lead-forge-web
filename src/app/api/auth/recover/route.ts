import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { email?: string };
    const email = (body.email || "").trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ ok: false, error: "Email is required." }, { status: 400 });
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

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Failed to process recovery request." }, { status: 500 });
  }
}
