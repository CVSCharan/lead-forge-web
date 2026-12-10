import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import postgres from "postgres";

function loadDotEnv() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf-8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const [k, ...rest] = trimmed.split("=");
    const key = k.trim();
    const val = rest.join("=").trim().replace(/^["']|["']$/g, "");
    if (!process.env[key] && val) process.env[key] = val;
  }
}

loadDotEnv();

const adminEmails = (process.env.ADMIN_EMAILS || "admin@leadforge.local")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

const seedRows = [
  ...adminEmails.map((email) => ({ id: crypto.randomUUID(), email, role: "admin" })),
  { id: crypto.randomUUID(), email: "demo@leadforge.local", role: "demo" },
];

async function seedViaSupabaseRest() {
  const sbUrl = process.env.SUPABASE_URL?.trim().replace(/\/$/, "");
  const sbKey = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)?.trim();
  if (!sbUrl || !sbKey) return false;

  const res = await fetch(`${sbUrl}/rest/v1/user_profiles?on_conflict=email`, {
    method: "POST",
    headers: {
      apikey: sbKey,
      Authorization: `Bearer ${sbKey}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates",
    },
    body: JSON.stringify(seedRows),
  });
  if (!res.ok) {
    throw new Error(`Supabase REST seed failed (${res.status}): ${await res.text()}`);
  }
  console.log(
    "Seeded user_profiles via Supabase REST:",
    seedRows.map((r) => `${r.email} (${r.role})`)
  );
  return true;
}

async function seedViaPostgres() {
  const sql = postgres(process.env.DIRECT_URL || process.env.DATABASE_URL);
  try {
    for (const row of seedRows) {
      await sql`
        INSERT INTO user_profiles (id, email, role)
        VALUES (${row.id}, ${row.email}, ${row.role})
        ON CONFLICT (email) DO UPDATE SET role = ${row.role}
      `;
    }
    console.log(
      "Seeded user_profiles via Postgres:",
      seedRows.map((r) => `${r.email} (${r.role})`)
    );
  } finally {
    await sql.end();
  }
}

async function main() {
  const usedRest = await seedViaSupabaseRest();
  if (!usedRest) {
    await seedViaPostgres();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
