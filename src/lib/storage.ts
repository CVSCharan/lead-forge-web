import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { loadEngineDotEnv } from "@/lib/env";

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
  email_type?: string;
  whatsapp: string;
  yt_subs: number;
  last_active_days?: number | null;
  has_link_in_bio: boolean;
  website_url?: string;
  website_status?: string;
  pitch_angle?: string;
  fired_signals?: string[];
  enrichment?: {
    bio_text?: string;
    top_videos?: { id: string; title: string }[];
    website_audit?: { reachable: boolean; status_code: number; title: string; issues: string[] } | null;
    external_links?: string[];
  };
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
  status: "running" | "completed" | "failed";
  created_at: string;
}

const DATA_DIR = path.resolve(process.cwd(), "..", "lead-forge-engine", "data");
const LEADS_FILE = path.join(DATA_DIR, "leads.json");
const RUNS_FILE = path.join(DATA_DIR, "runs.json");

async function getSupabaseConfig(): Promise<{ url: string; key: string } | null> {
  const engineEnv = await loadEngineDotEnv();
  const url = (process.env.SUPABASE_URL || engineEnv.SUPABASE_URL)?.trim();
  const key = (
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    engineEnv.SUPABASE_SECRET_KEY ||
    engineEnv.SUPABASE_SERVICE_ROLE_KEY
  )?.trim();
  if (!url || !key) return null;
  return { url: url.replace(/\/$/, ""), key };
}

async function sbFetch<T>(
  cfg: { url: string; key: string },
  endpoint: string,
  init?: RequestInit
): Promise<T | null> {
  try {
    const res = await fetch(`${cfg.url}/rest/v1/${endpoint}`, {
      ...init,
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
      cache: "no-store",
    });
    if (!res.ok) return null;
    if (res.status === 204) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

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

export interface LeadsQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  run_id?: string;
  pitch_angle?: string;
  contact?: string;
  website_gap_only?: boolean;
  min_score?: number;
  max_score?: number;
  date_from?: string;
  date_to?: string;
  sort?: "score_desc" | "score_asc" | "subs_desc" | "newest";
}

export interface LeadsPageResult {
  leads: StoredLead[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

function mapRowToStoredLead(r: Record<string, unknown>): StoredLead {
  return {
    id: String(r.id ?? ""),
    run_id: String(r.run_id ?? ""),
    niche_id: String(r.niche_id ?? ""),
    city: "",
    band_name: String(r.name ?? ""),
    ig_handle: String(r.instagram_handle ?? ""),
    email: String(r.email ?? ""),
    email_type: String(r.email_type ?? ""),
    whatsapp: String(r.whatsapp ?? ""),
    yt_subs: Number(r.youtube_subscribers ?? 0),
    last_active_days: r.last_active_days != null ? Number(r.last_active_days) : null,
    has_link_in_bio: !Boolean(r.has_custom_website),
    website_url: String(r.website_url ?? ""),
    website_status: String(r.website_status ?? ""),
    pitch_angle: String(r.pitch_angle ?? ""),
    fired_signals: Array.isArray(r.fired_signals) ? (r.fired_signals as string[]) : [],
    enrichment: (r.raw_payload as StoredLead["enrichment"]) ?? undefined,
    qualification_score: Number(r.qualification_score ?? 0),
    youtube_channel_id: String(r.youtube_channel_id ?? ""),
    source: String(r.source_platform ?? "youtube"),
    status: (r.status as LeadStatus) || "not_converted",
    follow_up_date: String(r.follow_up_date ?? ""),
    notes: String(r.notes ?? ""),
    client_details: (r.client_details as ClientDetails) ?? {},
    activity_log: [],
    created_at: String(r.created_at ?? ""),
    updated_at: String(r.updated_at ?? ""),
  };
}

const LEAD_SELECT_COLS =
  "id,run_id,niche_id,name,instagram_handle,email,email_type,whatsapp,youtube_subscribers,last_active_days,has_custom_website,website_url,website_status,pitch_angle,fired_signals,raw_payload,qualification_score,youtube_channel_id,source_platform,status,follow_up_date,notes,client_details,created_at,updated_at";

export async function getAllLeads(): Promise<StoredLead[]> {
  const sb = await getSupabaseConfig();
  if (sb) {
    const rows = await sbFetch<Record<string, unknown>[]>(
      sb,
      `leads?select=${LEAD_SELECT_COLS}&order=qualification_score.desc&limit=500`
    );
    if (rows) return rows.map(mapRowToStoredLead);
  }
  return readJson<StoredLead[]>(LEADS_FILE, []);
}

export async function queryLeads(params: LeadsQueryParams): Promise<LeadsPageResult> {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(100, Math.max(1, params.limit ?? 24));
  const offset = (page - 1) * limit;
  const sort = params.sort ?? "score_desc";

  const sb = await getSupabaseConfig();
  if (sb) {
    const qp = new URLSearchParams();
    qp.set("select", LEAD_SELECT_COLS);
    qp.set("limit", String(limit));
    qp.set("offset", String(offset));

    const orderMap: Record<string, string> = {
      score_asc: "qualification_score.asc",
      subs_desc: "youtube_subscribers.desc",
      newest: "created_at.desc",
      score_desc: "qualification_score.desc",
    };
    qp.set("order", orderMap[sort] ?? "qualification_score.desc");

    if (params.status && params.status !== "all") qp.append("status", `eq.${params.status}`);
    if (params.run_id && params.run_id !== "all") qp.append("run_id", `eq.${params.run_id}`);
    if (params.pitch_angle && params.pitch_angle !== "all") qp.append("pitch_angle", `eq.${params.pitch_angle}`);
    if (params.website_gap_only) qp.append("has_custom_website", "eq.false");
    if (params.min_score != null) qp.append("qualification_score", `gte.${params.min_score}`);
    if (params.max_score != null) qp.append("qualification_score", `lte.${params.max_score}`);
    if (params.date_from) qp.append("created_at", `gte.${params.date_from}T00:00:00Z`);
    if (params.date_to) qp.append("created_at", `lte.${params.date_to}T23:59:59Z`);

    if (params.contact === "email") qp.append("email", "not.is.null");
    else if (params.contact === "whatsapp") qp.append("whatsapp", "not.is.null");
    else if (params.contact === "instagram") qp.append("instagram_handle", "not.is.null");
    else if (params.contact === "any") {
      qp.append("or", "(email.not.is.null,whatsapp.not.is.null,instagram_handle.not.is.null)");
    }

    if (params.search?.trim()) {
      const q = params.search.trim().replace(/[,()]/g, "");
      qp.append("or", `(name.ilike.*${q}*,instagram_handle.ilike.*${q}*,email.ilike.*${q}*,whatsapp.ilike.*${q}*)`);
    }

    try {
      const res = await fetch(`${sb.url}/rest/v1/leads?${qp.toString()}`, {
        headers: {
          apikey: sb.key,
          Authorization: `Bearer ${sb.key}`,
          Prefer: "count=exact",
        },
        cache: "no-store",
      });
      if (res.ok) {
        const rows = (await res.json()) as Record<string, unknown>[];
        const range = res.headers.get("content-range") || "";
        const totalMatch = range.match(/\/(\d+)$/);
        const total = totalMatch ? Number(totalMatch[1]) : rows.length;
        return {
          leads: rows.map(mapRowToStoredLead),
          total,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        };
      }
    } catch {
      // fall through to local JSON fallback
    }
  }

  const all = await readJson<StoredLead[]>(LEADS_FILE, []);
  const minS = params.min_score ?? 0;
  const maxS = params.max_score ?? 100;
  const q = params.search?.trim().toLowerCase() ?? "";

  const filtered = all.filter((l) => {
    if (l.qualification_score < minS || l.qualification_score > maxS) return false;
    if (params.status && params.status !== "all" && l.status !== params.status) return false;
    if (params.run_id && params.run_id !== "all" && l.run_id !== params.run_id) return false;
    if (params.pitch_angle && params.pitch_angle !== "all" && l.pitch_angle !== params.pitch_angle) return false;
    if (params.website_gap_only && !l.has_link_in_bio) return false;
    if (params.contact === "any" && !(l.email || l.whatsapp || l.ig_handle)) return false;
    if (params.contact === "email" && !l.email) return false;
    if (params.contact === "whatsapp" && !l.whatsapp) return false;
    if (params.contact === "instagram" && !l.ig_handle) return false;
    if (params.date_from && l.created_at.slice(0, 10) < params.date_from) return false;
    if (params.date_to && l.created_at.slice(0, 10) > params.date_to) return false;
    if (q) {
      const hit =
        l.band_name.toLowerCase().includes(q) ||
        l.ig_handle.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.whatsapp.toLowerCase().includes(q);
      if (!hit) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (sort === "score_asc") return a.qualification_score - b.qualification_score;
    if (sort === "subs_desc") return b.yt_subs - a.yt_subs;
    if (sort === "newest") return b.created_at.localeCompare(a.created_at);
    return b.qualification_score - a.qualification_score;
  });

  const total = filtered.length;
  return {
    leads: filtered.slice(offset, offset + limit),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getLeadById(id: string): Promise<StoredLead | null> {
  const leads = await getAllLeads();
  return leads.find((l) => l.id === id) ?? null;
}

export async function getAllRuns(): Promise<ScrapeRun[]> {
  const sb = await getSupabaseConfig();
  if (sb) {
    const rows = await sbFetch<ScrapeRun[]>(sb, "scrape_runs?select=*&order=created_at.desc&limit=100");
    if (rows) return rows;
  }
  return readJson<ScrapeRun[]>(RUNS_FILE, []);
}

export async function saveScrapeRun(run: ScrapeRun): Promise<void> {
  const sb = await getSupabaseConfig();
  if (sb) {
    await sbFetch(sb, "scrape_runs", {
      method: "POST",
      body: JSON.stringify(run),
    });
  }
  const runs = await readJson<ScrapeRun[]>(RUNS_FILE, []);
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
    let enrichment: StoredLead["enrichment"] = undefined;
    if (row.enrichment_json) {
      try {
        enrichment = JSON.parse(row.enrichment_json) as StoredLead["enrichment"];
      } catch {
        enrichment = undefined;
      }
    }
    const firedSignals = (row.fired_signals || "").split("|").filter(Boolean);

    if (prev) {
      prev.run_id = meta.run_id;
      prev.yt_subs = Number(row.yt_subs || prev.yt_subs || 0);
      prev.last_active_days = row.last_upload_days ? Number(row.last_upload_days) : prev.last_active_days;
      prev.qualification_score = Number(row.qualification_score || prev.qualification_score || 0);
      prev.email = row.email || prev.email;
      prev.email_type = row.email_type || prev.email_type;
      prev.whatsapp = row.whatsapp || prev.whatsapp;
      prev.ig_handle = row.ig_handle || prev.ig_handle;
      prev.has_link_in_bio = row.has_link_in_bio === "True" || prev.has_link_in_bio;
      prev.website_url = row.website_url || prev.website_url;
      prev.website_status = row.website_status || prev.website_status;
      prev.pitch_angle = row.pitch_angle || prev.pitch_angle;
      prev.fired_signals = firedSignals.length ? firedSignals : prev.fired_signals;
      prev.enrichment = enrichment || prev.enrichment;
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
        email_type: row.email_type || "",
        whatsapp: row.whatsapp || "",
        yt_subs: Number(row.yt_subs || 0),
        last_active_days: row.last_upload_days ? Number(row.last_upload_days) : null,
        has_link_in_bio: row.has_link_in_bio === "True",
        website_url: row.website_url || "",
        website_status: row.website_status || "",
        pitch_angle: row.pitch_angle || "",
        fired_signals: firedSignals,
        enrichment,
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

  const sb = await getSupabaseConfig();
  if (sb && merged.length > 0) {
    const payload = merged.map((l) => ({
      id: l.id,
      run_id: l.run_id || null,
      slug: `${l.niche_id}-${l.band_name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${l.id.slice(0, 6)}`,
      niche_id: l.niche_id,
      niche_profile_version: "1.0.0",
      source_platform: l.source || "youtube",
      source_query: l.niche_id,
      name: l.band_name,
      youtube_channel_id: l.youtube_channel_id || null,
      youtube_subscribers: l.yt_subs,
      instagram_handle: l.ig_handle || null,
      email: l.email || null,
      email_type: l.email_type || null,
      whatsapp: l.whatsapp || null,
      last_active_days: l.last_active_days ?? null,
      has_custom_website: !l.has_link_in_bio,
      website_url: l.website_url || null,
      website_status: l.website_status || null,
      pitch_angle: l.pitch_angle || null,
      fired_signals: l.fired_signals ?? [],
      raw_payload: l.enrichment ?? {},
      qualification_score: l.qualification_score,
      status: l.status,
    }));
    for (let i = 0; i < payload.length; i += 100) {
      await sbFetch(sb, "leads?on_conflict=id", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify(payload.slice(i, i + 100)),
      });
    }
  }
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

  const sb = await getSupabaseConfig();
  if (sb) {
    await sbFetch(sb, `leads?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({
        status: current.status,
        follow_up_date: current.follow_up_date || null,
        notes: current.notes || null,
        client_details: current.client_details,
        updated_at: now,
      }),
    });
  }
  return current;
}

export async function createLeadRecord(input: {
  band_name: string;
  city?: string;
  niche_id?: string;
  email?: string;
  whatsapp?: string;
  ig_handle?: string;
  website_url?: string;
  notes?: string;
}): Promise<StoredLead> {
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const nicheId = (input.niche_id || "manual").trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-") || "manual";
  const websiteUrl = (input.website_url || "").trim();
  const hasSite = Boolean(websiteUrl);

  const created: StoredLead = {
    id,
    run_id: "",
    niche_id: nicheId,
    city: (input.city || "").trim(),
    band_name: input.band_name.trim(),
    ig_handle: (input.ig_handle || "").trim().replace(/^@/, ""),
    email: (input.email || "").trim().toLowerCase(),
    whatsapp: (input.whatsapp || "").trim(),
    yt_subs: 0,
    has_link_in_bio: !hasSite,
    website_url: websiteUrl,
    website_status: hasSite ? "needs_improvement" : "none",
    pitch_angle: hasSite ? "upgrade_site" : "new_site",
    fired_signals: ["manual_entry"],
    qualification_score: input.email || input.whatsapp ? 65 : 40,
    youtube_channel_id: "",
    source: "manual",
    status: "not_converted",
    follow_up_date: "",
    notes: (input.notes || "").trim(),
    client_details: {},
    activity_log: [
      {
        id: crypto.randomUUID(),
        action: "created",
        summary: "Added manually via Leads CRM",
        created_at: now,
      },
    ],
    created_at: now,
    updated_at: now,
  };

  const leads = await getAllLeads();
  leads.unshift(created);
  await writeJson(LEADS_FILE, leads);

  const sb = await getSupabaseConfig();
  if (sb) {
    await sbFetch(sb, "leads", {
      method: "POST",
      body: JSON.stringify({
        id: created.id,
        slug: `${nicheId}-${created.band_name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${id.slice(0, 6)}`,
        niche_id: created.niche_id,
        niche_profile_version: "1.0.0",
        source_platform: "manual",
        source_query: "manual",
        name: created.band_name,
        instagram_handle: created.ig_handle || null,
        email: created.email || null,
        whatsapp: created.whatsapp || null,
        has_custom_website: !created.has_link_in_bio,
        website_url: created.website_url || null,
        website_status: created.website_status || null,
        pitch_angle: created.pitch_angle || null,
        fired_signals: created.fired_signals ?? [],
        qualification_score: created.qualification_score,
        status: created.status,
        notes: created.notes || null,
      }),
    });
  }

  return created;
}
