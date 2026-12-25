import { cookies } from "next/headers";
import { AUTH_COOKIES, isAuthorizedAdminEmail, verifySupabaseJwt } from "@/lib/jwt";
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
  // Refresh cookies and role cookies are not authentication evidence by themselves.
  return Boolean(await getVerifiedAdminEmail());
}

export async function getCurrentRole(): Promise<UserRole> {
  return (await getVerifiedAdminEmail()) ? "admin" : "demo";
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
