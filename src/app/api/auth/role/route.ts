import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { role?: "admin" | "demo" };
    const role = body.role === "demo" ? "demo" : "admin";

    if (role === "admin" && process.env.ADMIN_EMAILS?.trim()) {
      return NextResponse.json(
        { ok: false, error: "Admin login requires Supabase OAuth / Magic Link in hosted mode." },
        { status: 403 }
      );
    }

    const res = NextResponse.json({ ok: true, role });
    res.cookies.set("lf_role", role, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    });
    return res;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }
}
