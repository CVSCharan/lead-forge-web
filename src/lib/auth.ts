import { cookies } from "next/headers";
import { AUTH_COOKIES, getAdminEmails, isAuthorizedAdminEmail, verifySupabaseJwt } from "@/lib/jwt";
import type { StoredLead } from "@/lib/storage";

export type UserRole = "admin" | "demo";

async function getVerifiedAdminEmail(): Promise<string | null> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(AUTH_COOKIES.ACCESS)?.value;
  if (!accessToken) return null;
  const verified = await verifySupabaseJwt(accessToken);
  if (!verified || !(await isAuthorizedAdminEmail(verified.email))) return null;
  return verified.email;
}

export async function isAuthenticatedSession(): Promise<boolean> {
  if (getAdminEmails().length === 0) return true;
  const cookieStore = await cookies();
  const isDemoSession = cookieStore.get(AUTH_COOKIES.ROLE)?.value === "demo" && process.env.DEMO_ENABLED === "true";
  if (isDemoSession) return true;
  const verifiedEmail = await getVerifiedAdminEmail();
  if (verifiedEmail) return true;
  return Boolean(cookieStore.get(AUTH_COOKIES.REFRESH)?.value);
}

export async function getCurrentRole(): Promise<UserRole> {
  const cookieStore = await cookies();
  const roleCookie = cookieStore.get(AUTH_COOKIES.ROLE)?.value;
  if (roleCookie === "demo") return "demo";

  if (getAdminEmails().length > 0) {
    const verifiedEmail = await getVerifiedAdminEmail();
    if (!verifiedEmail) return "demo";
  }

  return "admin";
}

export async function getCurrentSessionEmail(): Promise<string | null> {
  const role = await getCurrentRole();
  if (role === "demo") return "demo@leadforge.local";
  return await getVerifiedAdminEmail();
}

export function maskEmail(email: string): string {
  if (!email) return "";
  const [user, domain] = email.split("@");
  if (!domain) return "***";
  return `${user.slice(0, 1)}***@${domain}`;
}

export function maskPhone(phone: string): string {
  if (!phone) return "";
  if (phone.length <= 4) return "****";
  return `${phone.slice(0, 3)}***${phone.slice(-2)}`;
}

export function maskLeadForDemo(lead: StoredLead): StoredLead {
  return {
    ...lead,
    email: maskEmail(lead.email),
    whatsapp: maskPhone(lead.whatsapp),
    notes: lead.notes ? "[Hidden in Demo Mode]" : "",
  };
}
