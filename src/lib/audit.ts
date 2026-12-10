import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

export type AuditSeverity = "info" | "warn" | "error";

export interface AuditEvent {
  id: string;
  event: string;
  actor: string;
  severity: AuditSeverity;
  summary: string;
  created_at: string;
}

const LOCAL_DATA_DIR = path.resolve(process.cwd(), "..", "lead-forge-engine", "data");
const AUDIT_FILE = process.env.VERCEL
  ? path.join(os.tmpdir(), "lead-forge-audit-logs.json")
  : path.join(LOCAL_DATA_DIR, "audit-logs.json");

function getSupabaseRestConfig(): { url: string; key: string } | null {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/$/, "");
  const key = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)?.trim();
  if (!url || !key) return null;
  return { url, key };
}

export async function getAuditEvents(limit = 100): Promise<AuditEvent[]> {
  const sb = getSupabaseRestConfig();
  if (sb) {
    try {
      const res = await fetch(
        `${sb.url}/rest/v1/audit_logs?select=id,event,actor,severity,summary,created_at&order=created_at.desc&limit=${limit}`,
        {
          headers: { apikey: sb.key, Authorization: `Bearer ${sb.key}` },
          cache: "no-store",
        }
      );
      if (res.ok) {
        return (await res.json()) as AuditEvent[];
      }
    } catch {
      // Fall back to local/tmp JSON file if table is not yet migrated
    }
  }

  try {
    const raw = await fs.readFile(AUDIT_FILE, "utf-8");
    const items = JSON.parse(raw) as AuditEvent[];
    return items.slice(0, limit);
  } catch {
    return [];
  }
}

export async function logAuditEvent(input: {
  event: string;
  actor: string;
  severity?: AuditSeverity;
  summary: string;
}): Promise<void> {
  const entry: AuditEvent = {
    id: crypto.randomUUID(),
    event: input.event,
    actor: input.actor,
    severity: input.severity ?? "info",
    summary: input.summary,
    created_at: new Date().toISOString(),
  };

  const sb = getSupabaseRestConfig();
  if (sb) {
    try {
      const res = await fetch(`${sb.url}/rest/v1/audit_logs`, {
        method: "POST",
        headers: {
          apikey: sb.key,
          Authorization: `Bearer ${sb.key}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify(entry),
      });
      if (res.ok) return;
    } catch {
      // Fall back to local/tmp JSON file
    }
  }

  try {
    const existing = await getAuditEvents(250);
    await fs.mkdir(path.dirname(AUDIT_FILE), { recursive: true });
    await fs.writeFile(AUDIT_FILE, JSON.stringify([entry, ...existing].slice(0, 250), null, 2), "utf-8");
  } catch {
    // Audit logging is best-effort on read-only filesystems
  }
}
