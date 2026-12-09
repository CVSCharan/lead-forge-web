import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { AUTH_COOKIES, clearAuthCookies } from "@/lib/jwt";

export async function POST() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(AUTH_COOKIES.ACCESS)?.value;
  const supabaseUrl = process.env.SUPABASE_URL?.trim().replace(/\/$/, "");
  const publishableKey = (process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY)?.trim();

  if (accessToken && supabaseUrl && publishableKey) {
    try {
      await fetch(`${supabaseUrl}/auth/v1/logout`, {
        method: "POST",
        headers: {
          apikey: publishableKey,
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      });
    } catch {
      // Proceed with clearing cookies even if upstream revoke fails
    }
  }

  const res = NextResponse.json({ ok: true });
  clearAuthCookies(res);
  return res;
}
