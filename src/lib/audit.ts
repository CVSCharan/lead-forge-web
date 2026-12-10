import crypto from "node:crypto";
import fs from "node:fs/promises";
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

const DATA_DIR = path.resolve(process.cwd(), "..", "lead-forge-engine", "data");
const AUDIT_FILE = path.join(DATA_DIR, "audit-logs.json");

export async function getAuditEvents(limit = 100): Promise<AuditEvent[]> {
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
  try {
    const existing = await getAuditEvents(250);
    const entry: AuditEvent = {
      id: crypto.randomUUID(),
      event: input.event,
      actor: input.actor,
      severity: input.severity ?? "info",
      summary: input.summary,
      created_at: new Date().toISOString(),
    };
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(AUDIT_FILE, JSON.stringify([entry, ...existing].slice(0, 250), null, 2), "utf-8");
  } catch {
    // Audit logging is best-effort on read-only serverless filesystems
  }
}
