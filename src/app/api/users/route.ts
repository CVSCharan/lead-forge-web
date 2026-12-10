import { NextResponse } from "next/server";
import { sendTelegramAlert } from "@/lib/alerts";
import { logAuditEvent } from "@/lib/audit";
import { getCurrentRole, getCurrentSessionEmail } from "@/lib/auth";
import { loadEngineDotEnv } from "@/lib/env";
import { isValidEmail, validatePasswordStrength } from "@/lib/password";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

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

async function verifyAdminPassword(
  sb: { url: string; key: string },
  adminEmail: string | null,
  adminPassword: string | undefined
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  if (!adminEmail) {
    return { ok: false, status: 401, error: "Active Admin email session required." };
  }
  if (!adminPassword) {
    return { ok: false, status: 400, error: "Current Admin password confirmation is required." };
  }
  const engineEnv = await loadEngineDotEnv();
  const publishableKey =
    (
      process.env.SUPABASE_PUBLISHABLE_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      engineEnv.SUPABASE_PUBLISHABLE_KEY ||
      engineEnv.SUPABASE_ANON_KEY ||
      sb.key
    )?.trim() || sb.key;

  const res = await fetch(`${sb.url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: publishableKey, "Content-Type": "application/json" },
    body: JSON.stringify({ email: adminEmail, password: adminPassword }),
    cache: "no-store",
  });
  if (!res.ok) {
    await logAuditEvent({
      event: "team.reauth_failed",
      actor: adminEmail,
      severity: "warn",
      summary: "Admin password re-verification failed on team management action",
    });
    return { ok: false, status: 401, error: "Current Admin password is incorrect." };
  }
  return { ok: true };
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

  const ip = getClientIp(req);
  const rl = checkRateLimit(`users:mut:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: `Too many requests. Try again in ${rl.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const sb = await getSupabaseAdminConfig();
  if (!sb) {
    return NextResponse.json({ ok: false, error: "Supabase admin credentials not configured." }, { status: 500 });
  }

  try {
    const body = (await req.json()) as {
      email?: string;
      password?: string;
      role?: "admin" | "demo";
      adminPassword?: string;
    };
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";
    const targetRole: "admin" | "demo" = body.role === "demo" ? "demo" : "admin";

    if (!isValidEmail(email)) {
      return NextResponse.json({ ok: false, error: "A valid email address is required." }, { status: 400 });
    }
    const pwCheck = validatePasswordStrength(password);
    if (!pwCheck.valid) {
      return NextResponse.json({ ok: false, error: pwCheck.error || "Weak password." }, { status: 400 });
    }

    const actor = await getCurrentSessionEmail();
    const reauth = await verifyAdminPassword(sb, actor, body.adminPassword);
    if (!reauth.ok) {
      return NextResponse.json({ ok: false, error: reauth.error }, { status: reauth.status });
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
    const actorName = actor || "admin";
    await Promise.all([
      logAuditEvent({
        event: "team.user_created",
        actor: actorName,
        severity: "info",
        summary: `Created ${targetRole} user ${email}`,
      }),
      sendTelegramAlert({
        title: "Team Member Added",
        severity: "info",
        fields: { Email: email, Role: targetRole, By: actorName },
        actionPath: "/?tab=users",
      }),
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

  const ip = getClientIp(req);
  const rl = checkRateLimit(`users:mut:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: `Too many requests. Try again in ${rl.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const sb = await getSupabaseAdminConfig();
  if (!sb) {
    return NextResponse.json({ ok: false, error: "Supabase admin credentials not configured." }, { status: 500 });
  }

  try {
    const body = (await req.json()) as { id?: string; role?: "admin" | "demo"; adminPassword?: string };
    if (!body.id || (body.role !== "admin" && body.role !== "demo")) {
      return NextResponse.json({ ok: false, error: "Valid user id and role are required." }, { status: 400 });
    }

    if (body.role === "admin") {
      const actor = await getCurrentSessionEmail();
      const reauth = await verifyAdminPassword(sb, actor, body.adminPassword);
      if (!reauth.ok) {
        return NextResponse.json({ ok: false, error: reauth.error }, { status: reauth.status });
      }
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

  const ip = getClientIp(req);
  const rl = checkRateLimit(`users:mut:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: `Too many requests. Try again in ${rl.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const sb = await getSupabaseAdminConfig();
  if (!sb) {
    return NextResponse.json({ ok: false, error: "Supabase admin credentials not configured." }, { status: 500 });
  }

  const { searchParams } = new URL(req.url);
  const body = (await req.json().catch(() => ({}))) as { id?: string; adminPassword?: string };
  const id = (body.id || searchParams.get("id") || "").trim();
  const adminPassword = body.adminPassword || req.headers.get("x-admin-password") || undefined;
  if (!id) {
    return NextResponse.json({ ok: false, error: "Missing user id." }, { status: 400 });
  }

  const currentEmailRaw = await getCurrentSessionEmail();
  const reauth = await verifyAdminPassword(sb, currentEmailRaw, adminPassword);
  if (!reauth.ok) {
    return NextResponse.json({ ok: false, error: reauth.error }, { status: reauth.status });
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
    sendTelegramAlert({
      title: "Team Member Removed",
      severity: "warn",
      fields: { Target: targetEmail || id, By: currentEmail || "admin" },
      actionPath: "/?tab=audit",
    }),
  ]);

  return NextResponse.json({ ok: true, id });
}
