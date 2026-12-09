import { NextResponse, type NextRequest } from "next/server";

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

export function middleware(req: NextRequest) {
  const adminEmails = process.env.ADMIN_EMAILS?.trim();
  if (!adminEmails) {
    // Local / unconfigured mode: allow workspace access (respects lf_role cookie for demo preview)
    return NextResponse.next();
  }

  const { pathname } = req.nextUrl;
  if (PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.next();
  }

  const hasSupabaseSession = req.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.endsWith("-auth-token") && Boolean(c.value));
  const isDemoSession = req.cookies.get("lf_role")?.value === "demo" && process.env.DEMO_ENABLED === "true";

  if (!hasSupabaseSession && !isDemoSession) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = req.nextUrl.clone();
    loginUrl.pathname = "/login";
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|manifest.webmanifest|robots.txt).*)"],
};
