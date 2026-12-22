import { createRemoteJWKSet, type JWTPayload, jwtVerify } from "jose";
import type { NextResponse } from "next/server";

export const AUTH_COOKIES = {
  ACCESS: "sb-leadforge-auth-token",
  REFRESH: "sb-leadforge-refresh-token",
  ROLE: "lf_role",
} as const;

export interface VerifiedJwtSession {
  sub: string;
  email: string;
  exp: number;
  payload: JWTPayload;
}

let cachedJwksUrl = "";
let cachedJwks: ReturnType<typeof createRemoteJWKSet> | null = null;

function getJwks(jwksUrl: string) {
  if (!cachedJwks || cachedJwksUrl !== jwksUrl) {
    cachedJwksUrl = jwksUrl;
    cachedJwks = createRemoteJWKSet(new URL(jwksUrl));
  }
  return cachedJwks;
}

export function getAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/** An empty ADMIN_EMAILS list never grants access. */
export function isAdminEmailAllowed(email: string): boolean {
  const admins = getAdminEmails();
  return admins.length > 0 && admins.includes(email.trim().toLowerCase());
}

/**
 * Checks ADMIN_EMAILS first, then falls back to Supabase user_profiles (role = 'admin')
 * so staff/admins created in the Team UI can sign in without editing .env.
 * If neither source is configured, authorization fails closed.
 */
export async function isAuthorizedAdminEmail(email: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  if (isAdminEmailAllowed(normalized)) return true;

  const supabaseUrl = process.env.SUPABASE_URL?.trim().replace(/\/$/, "");
  const secretKey = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)?.trim();
  if (!supabaseUrl || !secretKey) return false;

  try {
    const res = await fetch(
      `${supabaseUrl}/rest/v1/user_profiles?email=eq.${encodeURIComponent(normalized)}&select=role&limit=1`,
      {
        headers: { apikey: secretKey, Authorization: `Bearer ${secretKey}` },
        cache: "no-store",
      }
    );
    if (!res.ok) return false;
    const rows = (await res.json()) as { role?: string }[];
    return rows[0]?.role === "admin";
  } catch {
    return false;
  }
}

/**
 * Verifies a Supabase access_token JWT against SUPABASE_JWKS_URL (RS256/ES256).
 * Fails closed when the Supabase URL/JWKS endpoint is not configured.
 */
export async function verifySupabaseJwt(token: string): Promise<VerifiedJwtSession | null> {
  if (!token) return null;
  const supabaseUrl = process.env.SUPABASE_URL?.trim().replace(/\/$/, "");
  const jwksUrl =
    process.env.SUPABASE_JWKS_URL?.trim() ||
    (supabaseUrl ? `${supabaseUrl}/auth/v1/.well-known/jwks.json` : "");

  if (!jwksUrl) return null;

  try {
    const jwks = getJwks(jwksUrl);
    const { payload } = await jwtVerify(token, jwks, {
      ...(supabaseUrl ? { issuer: `${supabaseUrl}/auth/v1` } : {}),
      audience: "authenticated",
    });

    const email = typeof payload.email === "string" ? payload.email.toLowerCase() : "";
    const sub = typeof payload.sub === "string" ? payload.sub : "";
    const exp = typeof payload.exp === "number" ? payload.exp : 0;
    if (!sub || !exp) return null;

    return { sub, email, exp, payload };
  } catch {
    return null;
  }
}

export function isJwtExpiringSoon(session: VerifiedJwtSession, thresholdSeconds = 60): boolean {
  const nowSec = Math.floor(Date.now() / 1000);
  return session.exp - nowSec <= thresholdSeconds;
}

export async function refreshSupabaseSession(refreshToken: string): Promise<{
  access_token: string;
  refresh_token: string;
  expires_in: number;
  email: string;
} | null> {
  if (!refreshToken) return null;
  const supabaseUrl = process.env.SUPABASE_URL?.trim().replace(/\/$/, "");
  const publishableKey = (process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY)?.trim();
  if (!supabaseUrl || !publishableKey) return null;

  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: {
        apikey: publishableKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refresh_token: refreshToken }),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      user?: { email?: string };
    };
    if (!data.access_token || !data.refresh_token) return null;

    return {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_in: data.expires_in ?? 3600,
      email: (data.user?.email || "").toLowerCase(),
    };
  } catch {
    return null;
  }
}

export function isHttpsRequest(req: Request): boolean {
  const proto = req.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return req.url.startsWith("https://");
}

export function setAuthCookies(
  res: NextResponse,
  opts: {
    accessToken: string;
    refreshToken?: string;
    expiresIn?: number;
    role: "admin" | "demo";
    secure: boolean;
  }
) {
  res.cookies.set(AUTH_COOKIES.ACCESS, opts.accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: opts.secure,
    path: "/",
    maxAge: opts.expiresIn ?? 3600,
  });
  if (opts.refreshToken) {
    res.cookies.set(AUTH_COOKIES.REFRESH, opts.refreshToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: opts.secure,
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  res.cookies.set(AUTH_COOKIES.ROLE, opts.role, {
    httpOnly: true,
    sameSite: "lax",
    secure: opts.secure,
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function clearAuthCookies(res: NextResponse) {
  res.cookies.delete(AUTH_COOKIES.ACCESS);
  res.cookies.delete(AUTH_COOKIES.REFRESH);
  res.cookies.delete(AUTH_COOKIES.ROLE);
}
