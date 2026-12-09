import { NextResponse, type NextRequest } from "next/server";
import {
  AUTH_COOKIES,
  clearAuthCookies,
  getAdminEmails,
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
  if (getAdminEmails().length === 0) {
    return NextResponse.next();
  }

  const { pathname } = req.nextUrl;
  if (PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.next();
  }

  const isDemoSession = req.cookies.get(AUTH_COOKIES.ROLE)?.value === "demo" && process.env.DEMO_ENABLED === "true";
  if (isDemoSession) {
    return NextResponse.next();
  }

  const accessToken = req.cookies.get(AUTH_COOKIES.ACCESS)?.value || "";
  const refreshToken = req.cookies.get(AUTH_COOKIES.REFRESH)?.value || "";

  if (accessToken) {
    const verified = await verifySupabaseJwt(accessToken);
    if (verified && (await isAuthorizedAdminEmail(verified.email))) {
      if (!isJwtExpiringSoon(verified, 60) || !refreshToken) {
        return NextResponse.next();
      }
      // Proactively rotate token when within 60s of expiry
      const rotated = await refreshSupabaseSession(refreshToken);
      const res = NextResponse.next();
      if (rotated) {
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
