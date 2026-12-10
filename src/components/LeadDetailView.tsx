"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Calendar,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Globe,
  Home,
  Loader2,
  Mail,
  MessageCircle,
  Play,
  Save,
  Send,
  Users,
  Video,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import type { UserRole } from "@/lib/auth";
import type { LeadStatus, StoredLead } from "@/lib/storage";

interface LeadDetailViewProps {
  initialLead: StoredLead;
  role: UserRole;
}

export function LeadDetailView({ initialLead, role }: LeadDetailViewProps) {
  const isDemo = role === "demo";
  const [lead, setLead] = useState<StoredLead>(initialLead);
  const [status, setStatus] = useState<LeadStatus>(initialLead.status);
  const [followUp, setFollowUp] = useState(initialLead.follow_up_date || "");
  const [notes, setNotes] = useState(initialLead.notes || "");
  const [domain, setDomain] = useState(initialLead.client_details?.custom_domain || "");
  const [venues, setVenues] = useState(initialLead.client_details?.past_venues || "");
  const [testimonials, setTestimonials] = useState(initialLead.client_details?.testimonials || "");
  const [saving, setSaving] = useState(false);
  const [pitching, setPitching] = useState(false);
  const [pitchOpen, setPitchOpen] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  async function handlePitch() {
    setPitching(true);
    setSavedMsg("");
    try {
      const res = await fetch("/api/leads/pitch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lead_id: lead.id, custom_note: notes }),
      });
      const data = (await res.json()) as { ok?: boolean; mode?: string; message?: string; error?: string };
      if (res.ok && data.ok) {
        setPitchOpen(false);
        setSavedMsg(
          data.mode === "n8n"
            ? "Lead sent to n8n AI Pitch workflow!"
            : data.message || "Pitch payload generated (preview mode)."
        );
      } else {
        setSavedMsg(data.error || "Could not trigger pitch webhook.");
      }
    } finally {
      setPitching(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    setSavedMsg("");
    try {
      const res = await fetch("/api/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: lead.id,
          status,
          follow_up_date: followUp,
          notes,
          client_details: {
            custom_domain: domain,
            past_venues: venues,
            testimonials,
          },
        }),
      });
      const data = (await res.json()) as { ok?: boolean; lead?: StoredLead; error?: string };
      if (res.ok && data.ok && data.lead) {
        setLead(data.lead);
        setSavedMsg("Changes saved.");
      } else {
        setSavedMsg(data.error || "Could not save changes.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      activeNav="leads"
      role={role}
      headerLeft={
        <h1 className="truncate text-sm sm:text-base font-semibold" style={{ fontFamily: "var(--font-display)" }}>
          Lead Details
        </h1>
      }
      headerRight={
        <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex">
          <Link href="/?tab=scraper">
            <Play className="size-3.5 text-primary" />
            New Scrape
          </Link>
        </Button>
      }
    >
      {/* In-Page Breadcrumb & Lead Header */}
      <div className="space-y-3">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <Link href="/" className="inline-flex items-center gap-1 hover:text-foreground transition-colors">
            <Home className="size-3.5" />
            Home
          </Link>
          <ChevronRight className="size-3.5 text-muted-foreground/60" />
          <Link href="/?tab=leads" className="inline-flex items-center gap-1 hover:text-foreground transition-colors">
            <Users className="size-3.5" />
            Leads
          </Link>
          <ChevronRight className="size-3.5 text-muted-foreground/60" />
          <span className="font-medium text-foreground truncate">{lead.band_name}</span>
        </nav>

        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
            {lead.band_name}
          </h2>
          <Badge variant="amber" className="font-mono">
            {lead.qualification_score}/100
          </Badge>
          {lead.pitch_angle && (
            <Badge variant={lead.pitch_angle === "upgrade_site" ? "amber" : "emerald"}>
              {lead.pitch_angle === "upgrade_site" ? "Pitch: Upgrade Site" : "Pitch: New Site"}
            </Badge>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* LEFT COLUMN: Contact, Audit, Bio, Videos, Activity */}
        <div className="grid gap-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Contact &amp; Online Presence</CardTitle>
              <CardDescription>
                {lead.city || lead.niche_id} · Discovered {lead.created_at.slice(0, 10)}
                {lead.last_active_days != null ? ` · Active ${lead.last_active_days}d ago` : ""}
              </CardDescription>
            </CardHeader>
            <Separator />
            <CardContent className="grid gap-4">
              <div className="flex flex-wrap gap-2">
                {lead.email && (
                  <Button variant="outline" size="sm" asChild>
                    <a href={`mailto:${lead.email}`}>
                      <Mail className="size-3.5" />
                      {lead.email}
                    </a>
                  </Button>
                )}
                {lead.whatsapp && (
                  <Button variant="outline" size="sm" asChild>
                    <a
                      href={`https://wa.me/${lead.whatsapp.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle className="size-3.5" />
                      {lead.whatsapp}
                    </a>
                  </Button>
                )}
                {lead.ig_handle && (
                  <Button variant="outline" size="sm" asChild>
                    <a
                      href={`https://instagram.com/${lead.ig_handle}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink className="size-3.5" />@{lead.ig_handle}
                    </a>
                  </Button>
                )}
                {lead.youtube_channel_id && (
                  <Button variant="outline" size="sm" asChild>
                    <a
                      href={`https://youtube.com/channel/${lead.youtube_channel_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Video className="size-3.5" />
                      YouTube ({lead.yt_subs.toLocaleString()} subs)
                    </a>
                  </Button>
                )}
                {lead.website_url && (
                  <Button variant="outline" size="sm" asChild>
                    <a href={lead.website_url} target="_blank" rel="noopener noreferrer">
                      <Globe className="size-3.5" />
                      Website ({lead.website_status || "link"})
                    </a>
                  </Button>
                )}
              </div>

              {lead.enrichment?.website_audit?.issues && lead.enrichment.website_audit.issues.length > 0 && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs">
                  <strong className="text-amber-500">Website Audit Findings:</strong>{" "}
                  <span className="font-mono">{lead.enrichment.website_audit.issues.join(", ")}</span>
                </div>
              )}

              {lead.fired_signals && lead.fired_signals.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {lead.fired_signals.map((sig) => (
                    <Badge key={sig} variant="secondary">
                      {sig}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {(lead.enrichment?.bio_text || (lead.enrichment?.top_videos?.length ?? 0) > 0) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Extracted Bio &amp; Recent Videos (AI Context)</CardTitle>
                <CardDescription>Context passed to the n8n + AI outreach and website stage.</CardDescription>
              </CardHeader>
              <Separator />
              <CardContent className="grid gap-4 text-sm">
                {lead.enrichment?.bio_text && (
                  <p className="text-muted-foreground whitespace-pre-line">{lead.enrichment.bio_text}</p>
                )}
                {lead.enrichment?.top_videos && lead.enrichment.top_videos.length > 0 && (
                  <div className="grid gap-2">
                    <Label>Recent Videos</Label>
                    {lead.enrichment.top_videos.map((v) => (
                      <a
                        key={v.id}
                        href={`https://youtube.com/watch?v=${v.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-xs hover:bg-muted/50"
                      >
                        <span className="truncate">{v.title || v.id}</span>
                        <ExternalLink className="size-3.5 shrink-0 opacity-60" />
                      </a>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Activity Timeline</CardTitle>
            </CardHeader>
            <Separator />
            <CardContent className="grid gap-2">
              {lead.activity_log.length === 0 ? (
                <p className="text-xs text-muted-foreground">No activity recorded yet.</p>
              ) : (
                lead.activity_log.map((act) => (
                  <div
                    key={act.id}
                    className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs"
                  >
                    <span>{act.summary}</span>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {act.created_at.slice(0, 16).replace("T", " ")}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN: Conversion & Client Deliverables */}
        <div className="grid gap-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Conversion &amp; Client Deliverables</CardTitle>
              <CardDescription>Track outreach status and store converted client details.</CardDescription>
            </CardHeader>
            <Separator />
            <CardContent className="grid gap-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label>Status</Label>
                  <Select value={status} onValueChange={(v) => setStatus(v as LeadStatus)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="not_converted">Not Converted</SelectItem>
                      <SelectItem value="contacted">Contacted</SelectItem>
                      <SelectItem value="replied">Replied</SelectItem>
                      <SelectItem value="converted">Converted (Client)</SelectItem>
                      <SelectItem value="archived">Archived</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-1.5">
                  <Label>
                    <Calendar className="size-3.5 text-primary" />
                    Follow-up Date
                  </Label>
                  <Input type="date" value={followUp} onChange={(e) => setFollowUp(e.target.value)} />
                </div>
              </div>

              <div className="grid gap-1.5">
                <Label>Outreach &amp; Consultation Notes</Label>
                <Textarea
                  rows={3}
                  placeholder="Call notes, pricing discussed, next step..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <Separator />

              <div className="grid gap-1.5">
                <Label>Custom Domain (Converted Client)</Label>
                <Input placeholder="e.g. theseherband.in" value={domain} onChange={(e) => setDomain(e.target.value)} />
              </div>

              <div className="grid gap-1.5">
                <Label>Past Venues / Credits</Label>
                <Input
                  placeholder="e.g. Hard Rock Cafe, Moonshine Project"
                  value={venues}
                  onChange={(e) => setVenues(e.target.value)}
                />
              </div>

              <div className="grid gap-1.5">
                <Label>Testimonials</Label>
                <Textarea
                  rows={3}
                  placeholder="Client testimonials or event reviews..."
                  value={testimonials}
                  onChange={(e) => setTestimonials(e.target.value)}
                />
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <Button type="button" disabled={saving || isDemo} onClick={handleSave} className="w-full">
                  {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                  {isDemo ? "Editing Disabled (Demo)" : "Save Lead Details"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={pitching || isDemo}
                  onClick={() => setPitchOpen(true)}
                  className="w-full"
                >
                  <Send className="size-4" />
                  Send to n8n Pitch
                </Button>
              </div>

              {savedMsg && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-500">
                  <CheckCircle2 className="size-4" />
                  <span>{savedMsg}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={pitchOpen} onOpenChange={setPitchOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Send className="size-4 text-primary" />
              Dispatch n8n AI Pitch
            </DialogTitle>
            <DialogDescription>
              Review the lead summary and custom note before sending to your n8n pitch webhook.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 text-xs">
            <div className="grid gap-2 rounded-xl border border-border bg-muted/30 p-3">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Lead</span>
                <span className="font-semibold">{lead.band_name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Pitch Angle</span>
                <Badge variant={lead.pitch_angle === "upgrade_site" ? "amber" : "emerald"}>
                  {lead.pitch_angle || (lead.has_link_in_bio ? "new_site" : "upgrade_site")}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Score</span>
                <span className="font-mono font-semibold">{lead.qualification_score}/100</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Contact</span>
                <span className="font-mono truncate max-w-[200px]">
                  {lead.email || lead.whatsapp || (lead.ig_handle ? `@${lead.ig_handle}` : "YouTube")}
                </span>
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="pitch-note-preview">Custom Pitch Note</Label>
              <Textarea
                id="pitch-note-preview"
                rows={3}
                placeholder="Optional angle or context for the AI pitch..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => setPitchOpen(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={pitching} onClick={handlePitch}>
              {pitching ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
              Confirm &amp; Dispatch
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
