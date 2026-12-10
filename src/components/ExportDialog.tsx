"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Download, FileJson, FileSpreadsheet, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  buildLeadsCsv,
  buildLeadsJson,
  EXPORT_COLUMNS,
  EXPORT_PRESETS,
  type ExportColumnKey,
  type ExportPresetId,
  extractUniqueContacts,
  getLeadExportValue,
} from "@/lib/export";
import type { StoredLead } from "@/lib/storage";

interface ExportDialogProps {
  leads: StoredLead[];
  isDemo: boolean;
}

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ExportDialog({ leads, isDemo }: ExportDialogProps) {
  const [open, setOpen] = useState(false);
  const [preset, setPreset] = useState<ExportPresetId>("outreach");
  const [columns, setColumns] = useState<ExportColumnKey[]>(EXPORT_PRESETS.outreach.columns);
  const [feedback, setFeedback] = useState("");

  const contacts = useMemo(() => extractUniqueContacts(leads), [leads]);
  const previewLeads = useMemo(() => leads.slice(0, 3), [leads]);

  function applyPreset(id: ExportPresetId) {
    setPreset(id);
    setColumns(EXPORT_PRESETS[id].columns);
    setFeedback("");
  }

  function toggleColumn(key: ExportColumnKey) {
    setColumns((prev) => {
      if (prev.includes(key)) {
        return prev.length > 1 ? prev.filter((c) => c !== key) : prev;
      }
      return [...prev, key];
    });
    setFeedback("");
  }

  function logExportAudit(format: string) {
    void fetch("/api/audit-logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event: "export.leads_downloaded",
        summary: `Exported ${leads.length} leads as ${format} (${columns.length} columns)`,
      }),
    }).catch(() => {});
  }

  function handleDownloadCsv() {
    const csv = buildLeadsCsv(leads, columns);
    triggerDownload(`lead-forge-export-${new Date().toISOString().slice(0, 10)}.csv`, csv, "text/csv;charset=utf-8;");
    logExportAudit("CSV");
    setFeedback(`Downloaded ${leads.length} leads as CSV.`);
  }

  function handleDownloadJson() {
    const json = buildLeadsJson(leads, columns);
    triggerDownload(`lead-forge-export-${new Date().toISOString().slice(0, 10)}.json`, json, "application/json");
    logExportAudit("JSON");
    setFeedback(`Downloaded ${leads.length} leads as JSON.`);
  }

  async function handleCopyList(kind: "emails" | "whatsapp") {
    const list = kind === "emails" ? contacts.emails : contacts.whatsapps;
    if (list.length === 0) return;
    await navigator.clipboard.writeText(list.join("\n"));
    setFeedback(`Copied ${list.length} unique ${kind === "emails" ? "emails" : "WhatsApp numbers"} to clipboard.`);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setFeedback("");
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="h-9" disabled={leads.length === 0 || isDemo}>
          <Download className="size-3.5" />
          Export
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <FileSpreadsheet className="size-4 text-primary" />
            Export Studio ({leads.length} Leads)
          </DialogTitle>
          <DialogDescription>
            Choose a column preset or customize fields, preview rows, and download formula-safe CSV or JSON.
          </DialogDescription>
        </DialogHeader>

        {isDemo && (
          <div className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-600 dark:text-amber-400">
            <ShieldAlert className="size-4 shrink-0" />
            Demo mode masks emails and phone numbers.
          </div>
        )}

        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-xs">Presets</Label>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(EXPORT_PRESETS) as ExportPresetId[]).map((id) => (
                <Button
                  key={id}
                  type="button"
                  size="sm"
                  variant={preset === id ? "default" : "outline"}
                  onClick={() => applyPreset(id)}
                >
                  {EXPORT_PRESETS[id].label}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Included Columns ({columns.length})</Label>
              <span className="text-[11px] text-muted-foreground">Click to toggle</span>
            </div>
            <div className="flex flex-wrap gap-1.5 rounded-xl border border-border bg-muted/20 p-3">
              {EXPORT_COLUMNS.map((col) => {
                const active = columns.includes(col.key);
                return (
                  <button
                    key={col.key}
                    type="button"
                    onClick={() => toggleColumn(col.key)}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] transition-colors ${
                      active
                        ? "border-primary/50 bg-primary/15 text-foreground font-medium"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {active && <Check className="size-3 text-primary" />}
                    {col.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs">Live Preview (Top 3 Matching Leads)</Label>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    {columns.slice(0, 6).map((col) => (
                      <th key={col} className="whitespace-nowrap px-2.5 py-2 font-medium">
                        {col}
                      </th>
                    ))}
                    {columns.length > 6 && <th className="px-2.5 py-2 font-medium">+{columns.length - 6} more</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {previewLeads.map((lead) => (
                    <tr key={lead.id}>
                      {columns.slice(0, 6).map((col) => (
                        <td key={col} className="max-w-[160px] truncate px-2.5 py-2 font-mono">
                          {String(getLeadExportValue(lead, col) || "—")}
                        </td>
                      ))}
                      {columns.length > 6 && <td className="px-2.5 py-2 text-muted-foreground">…</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {feedback && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-600 dark:text-emerald-400">
              <Check className="size-4 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}
        </div>

        <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between pt-2">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={contacts.emails.length === 0}
              onClick={() => void handleCopyList("emails")}
            >
              <Copy className="size-3.5" />
              Copy Emails
              <Badge variant="secondary" className="ml-1 px-1.5 text-[10px]">
                {contacts.emails.length}
              </Badge>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={contacts.whatsapps.length === 0}
              onClick={() => void handleCopyList("whatsapp")}
            >
              <Copy className="size-3.5" />
              Copy WhatsApp
              <Badge variant="secondary" className="ml-1 px-1.5 text-[10px]">
                {contacts.whatsapps.length}
              </Badge>
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleDownloadJson}>
              <FileJson className="size-3.5" />
              Download JSON
            </Button>
            <Button type="button" size="sm" onClick={handleDownloadCsv}>
              <Download className="size-3.5" />
              Download CSV
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
