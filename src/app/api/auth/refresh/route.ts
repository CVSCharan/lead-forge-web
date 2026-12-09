import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  AUTH_COOKIES,
  clearAuthCookies,
  isAuthorizedAdminEmail,
  isHttpsRequest,
  refreshSupabaseSession,
  setAuthCookies,
  verifySupabaseJwt,
} from "@/lib/jwt";

export async function POST(req: Request) {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(AUTH_COOKIES.REFRESH)?.value;
  if (!refreshToken) {
    return NextResponse.json({ ok: false, error: "No refresh token." }, { status: 401 });
  }

  const refreshed = await refreshSupabaseSession(refreshToken);
  if (!refreshed) {
    const res = NextResponse.json({ ok: false, error: "Session expired. Please sign in again." }, { status: 401 });
    clearAuthCookies(res);
    return res;
  }

  const verified = await verifySupabaseJwt(refreshed.access_token);
  const email = verified?.email || refreshed.email;
  if (!verified || (email && !(await isAuthorizedAdminEmail(email)))) {
    const res = NextResponse.json({ ok: false, error: "Forbidden." }, { status: 403 });
    clearAuthCookies(res);
    return res;
  }

  const res = NextResponse.json({ ok: true, role: "admin", email });
  setAuthCookies(res, {
    accessToken: refreshed.access_token,
    refreshToken: refreshed.refresh_token,
    expiresIn: refreshed.expires_in,
    role: "admin",
    secure: isHttpsRequest(req),
  });
  return res;
}
