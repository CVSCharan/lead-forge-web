import { NextResponse, type NextRequest } from "next/server";
import {
  AUTH_COOKIES,
  clearAuthCookies,
  isAuthorizedAdminEmail,
  isHttpsRequest,
  isJwtExpiringSoon,
  refreshSupabaseSession,
  setAuthCookies,
  verifySupabaseJwt,
} from "@/lib/jwt";

const PUBLIC_PREFIXES = [
  "/login",
  "/forgot-password",
  "/reset-password",
  "/auth",
  "/preview",
  "/client",
  "/api/booking",
  "/api/claim",
  "/api/auth",
  "/api/health",
  "/_next",
  "/favicon.ico",
  "/icon.svg",
  "/manifest.webmanifest",
  "/robots.txt",
];

function unauthorizedResponse(req: NextRequest, clear = false) {
  const { pathname } = req.nextUrl;
  const res = pathname.startsWith("/api/")
    ? NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 })
    : NextResponse.redirect(new URL("/login", req.url));
  if (clear) clearAuthCookies(res);
  return res;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.next();
  }

  // A role cookie is only a display hint, never proof of authentication.
  // Demo access remains disabled until backed by a separately verified session.
  const accessToken = req.cookies.get(AUTH_COOKIES.ACCESS)?.value || "";
  const refreshToken = req.cookies.get(AUTH_COOKIES.REFRESH)?.value || "";

  if (accessToken) {
    const verified = await verifySupabaseJwt(accessToken);
    if (verified && (await isAuthorizedAdminEmail(verified.email))) {
      if (!isJwtExpiringSoon(verified, 60) || !refreshToken) {
        return NextResponse.next();
      }
      const rotated = await refreshSupabaseSession(refreshToken);
      const res = NextResponse.next();
      if (rotated) {
        const refreshed = await verifySupabaseJwt(rotated.access_token);
        if (!refreshed || !(await isAuthorizedAdminEmail(refreshed.email))) {
          return unauthorizedResponse(req, true);
        }
        setAuthCookies(res, {
          accessToken: rotated.access_token,
          refreshToken: rotated.refresh_token,
          expiresIn: rotated.expires_in,
          role: "admin",
          secure: isHttpsRequest(req),
        });
      }
      return res;
    }
  }

  if (refreshToken) {
    const rotated = await refreshSupabaseSession(refreshToken);
    if (rotated) {
      const verified = await verifySupabaseJwt(rotated.access_token);
      if (verified && (await isAuthorizedAdminEmail(verified.email))) {
        const res = NextResponse.next();
        setAuthCookies(res, {
          accessToken: rotated.access_token,
          refreshToken: rotated.refresh_token,
          expiresIn: rotated.expires_in,
          role: "admin",
          secure: isHttpsRequest(req),
        });
        return res;
      }
    }
    return unauthorizedResponse(req, true);
  }

  return unauthorizedResponse(req, false);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|manifest.webmanifest|robots.txt).*)"],
};
