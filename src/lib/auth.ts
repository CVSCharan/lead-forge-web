import { cookies } from "next/headers";
import type { StoredLead } from "@/lib/storage";

export type UserRole = "admin" | "demo";

export async function getCurrentRole(): Promise<UserRole> {
  const cookieStore = await cookies();
  const roleCookie = cookieStore.get("lf_role")?.value;
  if (roleCookie === "demo") return "demo";
  return "admin";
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
