import type { StoredLead } from "@/lib/storage";

export type ExportColumnKey =
  | "band_name"
  | "status"
  | "qualification_score"
  | "email"
  | "email_type"
  | "whatsapp"
  | "ig_handle"
  | "pitch_angle"
  | "website_url"
  | "website_status"
  | "yt_subs"
  | "last_active_days"
  | "has_link_in_bio"
  | "fired_signals"
  | "city"
  | "niche_id"
  | "youtube_channel_id"
  | "follow_up_date"
  | "notes"
  | "custom_domain"
  | "created_at";

export interface ExportColumnDef {
  key: ExportColumnKey;
  label: string;
}

export const EXPORT_COLUMNS: ExportColumnDef[] = [
  { key: "band_name", label: "Name" },
  { key: "status", label: "Status" },
  { key: "qualification_score", label: "Score" },
  { key: "email", label: "Email" },
  { key: "email_type", label: "Email Type" },
  { key: "whatsapp", label: "WhatsApp" },
  { key: "ig_handle", label: "Instagram" },
  { key: "pitch_angle", label: "Pitch Angle" },
  { key: "website_url", label: "Website URL" },
  { key: "website_status", label: "Website Status" },
  { key: "yt_subs", label: "YT Subscribers" },
  { key: "last_active_days", label: "Last Active (Days)" },
  { key: "has_link_in_bio", label: "Bio-Link Only" },
  { key: "fired_signals", label: "Fired Signals" },
  { key: "city", label: "City" },
  { key: "niche_id", label: "Niche" },
  { key: "youtube_channel_id", label: "YouTube Channel ID" },
  { key: "follow_up_date", label: "Follow-up Date" },
  { key: "notes", label: "Notes" },
  { key: "custom_domain", label: "Custom Domain" },
  { key: "created_at", label: "Created At" },
];

export type ExportPresetId = "outreach" | "full" | "contacts";

export const EXPORT_PRESETS: Record<ExportPresetId, { label: string; columns: ExportColumnKey[] }> = {
  outreach: {
    label: "Outreach Ready",
    columns: [
      "band_name",
      "email",
      "email_type",
      "whatsapp",
      "ig_handle",
      "pitch_angle",
      "website_url",
      "website_status",
      "qualification_score",
    ],
  },
  full: {
    label: "Full CRM",
    columns: EXPORT_COLUMNS.map((c) => c.key),
  },
  contacts: {
    label: "Minimal Contacts",
    columns: ["band_name", "email", "whatsapp", "ig_handle"],
  },
};

export function getLeadExportValue(lead: StoredLead, key: ExportColumnKey): string | number | boolean {
  switch (key) {
    case "fired_signals":
      return (lead.fired_signals ?? []).join(" | ");
    case "custom_domain":
      return lead.client_details?.custom_domain ?? "";
    case "last_active_days":
      return lead.last_active_days ?? "";
    default:
      return (lead[key] ?? "") as string | number | boolean;
  }
}

/**
 * Neutralizes spreadsheet formula injection (=, +, -, @, tab, CR) and quotes RFC 4180 cells.
 */
export function sanitizeCsvCell(value: unknown): string {
  let str = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

export function buildLeadsCsv(leads: StoredLead[], columns: ExportColumnKey[]): string {
  const header = columns.map(sanitizeCsvCell).join(",");
  const rows = leads.map((lead) =>
    columns.map((col) => sanitizeCsvCell(getLeadExportValue(lead, col))).join(",")
  );
  return `\uFEFF${[header, ...rows].join("\n")}`;
}

export function buildLeadsJson(leads: StoredLead[], columns: ExportColumnKey[]): string {
  const projected = leads.map((lead) => {
    const obj: Record<string, unknown> = {};
    for (const col of columns) {
      obj[col] = getLeadExportValue(lead, col);
    }
    return obj;
  });
  return JSON.stringify(projected, null, 2);
}

export function extractUniqueContacts(leads: StoredLead[]): { emails: string[]; whatsapps: string[] } {
  const emails = Array.from(new Set(leads.map((l) => l.email.trim()).filter(Boolean)));
  const whatsapps = Array.from(new Set(leads.map((l) => l.whatsapp.trim()).filter(Boolean)));
  return { emails, whatsapps };
}
