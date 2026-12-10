import { NextResponse } from "next/server";
import { sendTelegramAlert } from "@/lib/alerts";
import { logAuditEvent } from "@/lib/audit";
import { getCurrentRole, getCurrentSessionEmail } from "@/lib/auth";
import { loadEngineDotEnv } from "@/lib/env";

async function getSupabaseAdminConfig(): Promise<{ url: string; key: string } | null> {
  const engineEnv = await loadEngineDotEnv();
  const url = (process.env.SUPABASE_URL || engineEnv.SUPABASE_URL)?.trim().replace(/\/$/, "");
  const key = (
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    engineEnv.SUPABASE_SECRET_KEY ||
    engineEnv.SUPABASE_SERVICE_ROLE_KEY
  )?.trim();
  if (!url || !key) return null;
  return { url, key };
}

interface UserProfileRow {
  id: string;
  email: string;
  role: "admin" | "demo";
  created_at: string;
}

interface SupabaseAuthUser {
  id: string;
  email?: string;
  last_sign_in_at?: string | null;
  email_confirmed_at?: string | null;
}

export async function GET() {
  const role = await getCurrentRole();
  if (role !== "admin") {
    return NextResponse.json({ ok: false, error: "Forbidden: Admin role required." }, { status: 403 });
  }

  const sb = await getSupabaseAdminConfig();
  if (!sb) {
    return NextResponse.json({ ok: false, error: "Supabase admin credentials not configured." }, { status: 500 });
  }

  const headers = { apikey: sb.key, Authorization: `Bearer ${sb.key}` };

  const [profilesRes, authRes] = await Promise.all([
    fetch(`${sb.url}/rest/v1/user_profiles?select=id,email,role,created_at&order=created_at.desc`, {
      headers,
      cache: "no-store",
    }),
    fetch(`${sb.url}/auth/v1/admin/users?per_page=100`, {
      headers,
      cache: "no-store",
    }),
  ]);

  const profiles = profilesRes.ok ? ((await profilesRes.json()) as UserProfileRow[]) : [];
  const authData = authRes.ok ? ((await authRes.json()) as { users?: SupabaseAuthUser[] }) : { users: [] };
  const authByEmail = new Map<string, SupabaseAuthUser>();
  for (const u of authData.users ?? []) {
    if (u.email) authByEmail.set(u.email.toLowerCase(), u);
  }

  const users = profiles.map((p) => {
    const authUser = authByEmail.get(p.email.toLowerCase());
    return {
      id: p.id,
      email: p.email,
      role: p.role,
      created_at: p.created_at,
      auth_ready: Boolean(authUser),
      last_sign_in_at: authUser?.last_sign_in_at ?? null,
    };
  });

  return NextResponse.json({ ok: true, users });
}

export async function POST(req: Request) {
  const role = await getCurrentRole();
  if (role !== "admin") {
    return NextResponse.json({ ok: false, error: "Forbidden: Admin role required." }, { status: 403 });
  }

  const sb = await getSupabaseAdminConfig();
  if (!sb) {
    return NextResponse.json({ ok: false, error: "Supabase admin credentials not configured." }, { status: 500 });
  }

  try {
    const body = (await req.json()) as { email?: string; password?: string; role?: "admin" | "demo" };
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";
    const targetRole: "admin" | "demo" = body.role === "demo" ? "demo" : "admin";

    if (!email || !email.includes("@")) {
      return NextResponse.json({ ok: false, error: "Valid email is required." }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ ok: false, error: "Password must be at least 8 characters." }, { status: 400 });
    }

    const headers = {
      apikey: sb.key,
      Authorization: `Bearer ${sb.key}`,
      "Content-Type": "application/json",
    };

    const createAuthRes = await fetch(`${sb.url}/auth/v1/admin/users`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        email,
        password,
        email_confirm: true,
        user_metadata: { role: targetRole },
      }),
    });

    const authJson = (await createAuthRes.json()) as { id?: string; msg?: string; error_description?: string };
    if (!createAuthRes.ok || !authJson.id) {
      return NextResponse.json(
        { ok: false, error: authJson.error_description || authJson.msg || "Could not create Supabase auth user." },
        { status: createAuthRes.status || 400 }
      );
    }

    const profileRes = await fetch(`${sb.url}/rest/v1/user_profiles?on_conflict=email`, {
      method: "POST",
      headers: { ...headers, Prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify({ id: authJson.id, email, role: targetRole }),
    });

    if (!profileRes.ok) {
      return NextResponse.json({ ok: false, error: "User created in Auth, but profile sync failed." }, { status: 500 });
    }

    const saved = ((await profileRes.json()) as UserProfileRow[])[0];
    const actor = (await getCurrentSessionEmail()) || "admin";
    await Promise.all([
      logAuditEvent({
        event: "team.user_created",
        actor,
        severity: "info",
        summary: `Created ${targetRole} user ${email}`,
      }),
      sendTelegramAlert("Team Member Added", [`Email: ${email}`, `Role: ${targetRole}`, `By: ${actor}`]),
    ]);
    return NextResponse.json({
      ok: true,
      user: {
        ...saved,
        auth_ready: true,
        last_sign_in_at: null,
      },
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid user payload." }, { status: 400 });
  }
}

export async function PATCH(req: Request) {
  const role = await getCurrentRole();
  if (role !== "admin") {
    return NextResponse.json({ ok: false, error: "Forbidden: Admin role required." }, { status: 403 });
  }

  const sb = await getSupabaseAdminConfig();
  if (!sb) {
    return NextResponse.json({ ok: false, error: "Supabase admin credentials not configured." }, { status: 500 });
  }

  try {
    const body = (await req.json()) as { id?: string; role?: "admin" | "demo" };
    if (!body.id || (body.role !== "admin" && body.role !== "demo")) {
      return NextResponse.json({ ok: false, error: "Valid user id and role are required." }, { status: 400 });
    }

    const res = await fetch(`${sb.url}/rest/v1/user_profiles?id=eq.${encodeURIComponent(body.id)}`, {
      method: "PATCH",
      headers: {
        apikey: sb.key,
        Authorization: `Bearer ${sb.key}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({ role: body.role }),
    });

    if (!res.ok) {
      return NextResponse.json({ ok: false, error: "Failed to update user role." }, { status: 500 });
    }
    const rows = (await res.json()) as UserProfileRow[];
    const actor = (await getCurrentSessionEmail()) || "admin";
    await logAuditEvent({
      event: "team.role_updated",
      actor,
      severity: "info",
      summary: `Updated user ${rows[0]?.email || body.id} role to ${body.role}`,
    });
    return NextResponse.json({ ok: true, user: rows[0] ?? null });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid update payload." }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const role = await getCurrentRole();
  if (role !== "admin") {
    return NextResponse.json({ ok: false, error: "Forbidden: Admin role required." }, { status: 403 });
  }

  const sb = await getSupabaseAdminConfig();
  if (!sb) {
    return NextResponse.json({ ok: false, error: "Supabase admin credentials not configured." }, { status: 500 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ ok: false, error: "Missing user id." }, { status: 400 });
  }

  const headers = { apikey: sb.key, Authorization: `Bearer ${sb.key}` };

  // Prevent deleting demo@leadforge.local or yourself
  const targetRes = await fetch(`${sb.url}/rest/v1/user_profiles?id=eq.${encodeURIComponent(id)}&select=email`, {
    headers,
    cache: "no-store",
  });
  const targets = targetRes.ok ? ((await targetRes.json()) as { email: string }[]) : [];
  const targetEmail = targets[0]?.email?.toLowerCase();
  const currentEmail = (await getCurrentSessionEmail())?.toLowerCase();

  if (targetEmail === "demo@leadforge.local" || targetEmail === "admin@leadforge.local") {
    return NextResponse.json({ ok: false, error: "System seed accounts cannot be deleted." }, { status: 400 });
  }
  if (currentEmail && targetEmail === currentEmail) {
    return NextResponse.json({ ok: false, error: "You cannot delete your own active account." }, { status: 400 });
  }

  // Delete from Supabase Auth (ignore 404 if seeded-only)
  await fetch(`${sb.url}/auth/v1/admin/users/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers,
  });

  await fetch(`${sb.url}/rest/v1/user_profiles?id=eq.${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers,
  });

  await Promise.all([
    logAuditEvent({
      event: "team.user_deleted",
      actor: currentEmail || "admin",
      severity: "warn",
      summary: `Deleted user ${targetEmail || id}`,
    }),
    sendTelegramAlert("Team Member Removed", [
      `Target: ${targetEmail || id}`,
      `By: ${currentEmail || "admin"}`,
    ]),
  ]);

  return NextResponse.json({ ok: true, id });
}
