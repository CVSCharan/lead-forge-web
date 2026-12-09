import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

export type LeadStatus = "not_converted" | "contacted" | "replied" | "converted" | "archived";

export interface LeadActivity {
  id: string;
  action: string;
  summary: string;
  created_at: string;
}

export interface ClientDetails {
  custom_domain?: string;
  past_venues?: string;
  testimonials?: string;
  deliverable_notes?: string;
}

export interface StoredLead {
  id: string;
  run_id: string;
  niche_id: string;
  city: string;
  band_name: string;
  ig_handle: string;
  email: string;
  whatsapp: string;
  yt_subs: number;
  has_link_in_bio: boolean;
  qualification_score: number;
  youtube_channel_id: string;
  source: string;
  status: LeadStatus;
  follow_up_date: string;
  notes: string;
  client_details: ClientDetails;
  activity_log: LeadActivity[];
  created_at: string;
  updated_at: string;
}

export interface ScrapeRun {
  id: string;
  niche_id: string;
  display_name: string;
  city: string;
  mode: "dry_run" | "live";
  platforms: Record<string, boolean>;
  keywords: string[];
  leads_found: number;
  reachable_count: number;
  quota_used: number;
  status: "completed" | "failed";
  created_at: string;
}

const DATA_DIR = path.resolve(process.cwd(), "..", "lead-forge-engine", "data");
const LEADS_FILE = path.join(DATA_DIR, "leads.json");
const RUNS_FILE = path.join(DATA_DIR, "runs.json");

async function readJson<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson<T>(filePath: string, data: T): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf-8");
}

export async function getAllLeads(): Promise<StoredLead[]> {
  return readJson<StoredLead[]>(LEADS_FILE, []);
}

export async function getAllRuns(): Promise<ScrapeRun[]> {
  return readJson<ScrapeRun[]>(RUNS_FILE, []);
}

export async function saveScrapeRun(run: ScrapeRun): Promise<void> {
  const runs = await getAllRuns();
  runs.unshift(run);
  await writeJson(RUNS_FILE, runs.slice(0, 200));
}

export async function upsertScrapedLeads(
  csvRows: Record<string, string>[],
  meta: { run_id: string; niche_id: string; city: string }
): Promise<StoredLead[]> {
  const existing = await getAllLeads();
  const byKey = new Map<string, StoredLead>();
  for (const lead of existing) {
    const key =
      lead.youtube_channel_id ||
      lead.ig_handle.toLowerCase() ||
      lead.email.toLowerCase() ||
      lead.band_name.toLowerCase();
    byKey.set(key, lead);
  }

  const now = new Date().toISOString();

  for (const row of csvRows) {
    const key =
      row.youtube_channel_id ||
      (row.ig_handle || "").toLowerCase() ||
      (row.email || "").toLowerCase() ||
      (row.band_name || "").toLowerCase();
    if (!key) continue;

    const prev = byKey.get(key);
    if (prev) {
      prev.run_id = meta.run_id;
      prev.yt_subs = Number(row.yt_subs || prev.yt_subs || 0);
      prev.qualification_score = Number(row.qualification_score || prev.qualification_score || 0);
      prev.email = row.email || prev.email;
      prev.whatsapp = row.whatsapp || prev.whatsapp;
      prev.ig_handle = row.ig_handle || prev.ig_handle;
      prev.has_link_in_bio = row.has_link_in_bio === "True" || prev.has_link_in_bio;
      prev.updated_at = now;
      prev.activity_log.unshift({
        id: crypto.randomUUID(),
        action: "re_scraped",
        summary: `Updated from scrape run (${meta.niche_id})`,
        created_at: now,
      });
    } else {
      byKey.set(key, {
        id: crypto.randomUUID(),
        run_id: meta.run_id,
        niche_id: meta.niche_id,
        city: meta.city,
        band_name: row.band_name || "Unknown",
        ig_handle: row.ig_handle || "",
        email: row.email || "",
        whatsapp: row.whatsapp || "",
        yt_subs: Number(row.yt_subs || 0),
        has_link_in_bio: row.has_link_in_bio === "True",
        qualification_score: Number(row.qualification_score || 0),
        youtube_channel_id: row.youtube_channel_id || "",
        source: row.source || "youtube",
        status: "not_converted",
        follow_up_date: "",
        notes: "",
        client_details: {},
        activity_log: [
          {
            id: crypto.randomUUID(),
            action: "discovered",
            summary: `Discovered via ${row.source || "youtube"} (${meta.niche_id})`,
            created_at: now,
          },
        ],
        created_at: now,
        updated_at: now,
      });
    }
  }

  const merged = Array.from(byKey.values()).sort((a, b) => b.qualification_score - a.qualification_score);
  await writeJson(LEADS_FILE, merged);
  return merged;
}

export async function updateLeadRecord(
  id: string,
  patch: {
    status?: LeadStatus;
    follow_up_date?: string;
    notes?: string;
    client_details?: ClientDetails;
  }
): Promise<StoredLead | null> {
  const leads = await getAllLeads();
  const idx = leads.findIndex((l) => l.id === id);
  if (idx === -1) return null;

  const current = leads[idx];
  const now = new Date().toISOString();
  const changes: string[] = [];

  if (patch.status && patch.status !== current.status) {
    changes.push(`Status: ${current.status} → ${patch.status}`);
    current.status = patch.status;
  }
  if (patch.follow_up_date !== undefined && patch.follow_up_date !== current.follow_up_date) {
    changes.push(`Follow-up set to ${patch.follow_up_date || "none"}`);
    current.follow_up_date = patch.follow_up_date;
  }
  if (patch.notes !== undefined && patch.notes !== current.notes) {
    changes.push("Updated notes");
    current.notes = patch.notes;
  }
  if (patch.client_details) {
    current.client_details = { ...current.client_details, ...patch.client_details };
    changes.push("Updated client details");
  }

  current.updated_at = now;
  if (changes.length > 0) {
    current.activity_log.unshift({
      id: crypto.randomUUID(),
      action: "updated",
      summary: changes.join(" · "),
      created_at: now,
    });
  }

  leads[idx] = current;
  await writeJson(LEADS_FILE, leads);
  return current;
}
