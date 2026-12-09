import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { access_token?: string; password?: string };
    if (!body.access_token || !body.password || body.password.length < 8) {
      return NextResponse.json(
        { ok: false, error: "Valid recovery token and password (8+ chars) required." },
        { status: 400 }
      );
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

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Failed to reset password." }, { status: 500 });
  }
}
