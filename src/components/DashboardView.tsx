"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Database,
  Flame,
  Globe,
  History,
  Mail,
  MessageCircle,
  Play,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import type { NavSection } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { UserRole } from "@/lib/auth";
import type { ScrapeRun, StoredLead } from "@/lib/storage";

interface DashboardViewProps {
  leads: StoredLead[];
  runs: ScrapeRun[];
  role: UserRole;
  onNavigate: (nav: NavSection) => void;
}

export function DashboardView({ leads, runs, role, onNavigate }: DashboardViewProps) {
  const isDemo = role === "demo";
  const totalLeads = leads.length;
  const reachable = leads.filter((l) => l.email || l.whatsapp || l.ig_handle).length;
  const qualified = leads.filter((l) => l.qualification_score >= 55).length;
  const newSiteCount = leads.filter((l) => l.pitch_angle === "new_site").length;
  const upgradeSiteCount = leads.filter((l) => l.pitch_angle === "upgrade_site").length;
  const pitchOpps = newSiteCount + upgradeSiteCount;

  const statusCounts = {
    not_converted: leads.filter((l) => l.status === "not_converted").length,
    contacted: leads.filter((l) => l.status === "contacted").length,
    replied: leads.filter((l) => l.status === "replied").length,
    converted: leads.filter((l) => l.status === "converted").length,
  };

  const topLeads = [...leads]
    .sort((a, b) => b.qualification_score - a.qualification_score)
    .slice(0, 6);

  const recentRuns = runs.slice(0, 4);
  const qualifiedPct = totalLeads > 0 ? Math.round((qualified / totalLeads) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Welcome / Quick Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card/70 px-5 py-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
              Lead Forge Overview
            </h2>
            <Badge variant={isDemo ? "outline" : "emerald"} className="text-[11px]">
              {isDemo ? "Demo Read-Only" : "Admin Workspace"}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Track discovered leads, website pitch opportunities, outreach pipeline, and recent discovery runs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" onClick={() => onNavigate("scraper")}>
            <Play className="size-3.5" />
            New Discovery Scrape
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => onNavigate("leads")}>
            <Database className="size-3.5" />
            Browse Leads ({totalLeads})
          </Button>
          {!isDemo && (
            <Button type="button" variant="ghost" size="sm" onClick={() => onNavigate("users")}>
              <Users className="size-3.5" />
              Team
            </Button>
          )}
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5 gap-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Total Leads</span>
            <Database className="size-4 text-primary" />
          </div>
          <div className="font-mono text-2xl font-bold">{totalLeads}</div>
          <div className="text-xs text-muted-foreground">
            <span className="font-mono font-medium text-foreground">{reachable}</span> reachable contacts
          </div>
        </Card>

        <Card className="p-5 gap-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Qualified (Score ≥ 55)</span>
            <Flame className="size-4 text-amber-500" />
          </div>
          <div className="font-mono text-2xl font-bold">{qualified}</div>
          <div className="text-xs text-muted-foreground">
            <span className="font-mono font-medium text-foreground">{qualifiedPct}%</span> of total database
          </div>
        </Card>

        <Card className="p-5 gap-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Website Pitch Opps</span>
            <Sparkles className="size-4 text-primary" />
          </div>
          <div className="font-mono text-2xl font-bold">{pitchOpps}</div>
          <div className="text-xs text-muted-foreground">
            <span className="font-mono text-foreground">{newSiteCount}</span> new ·{" "}
            <span className="font-mono text-foreground">{upgradeSiteCount}</span> upgrade
          </div>
        </Card>

        <Card className="p-5 gap-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Converted Clients</span>
            <CheckCircle2 className="size-4 text-emerald-500" />
          </div>
          <div className="font-mono text-2xl font-bold text-emerald-500">{statusCounts.converted}</div>
          <div className="text-xs text-muted-foreground">
            <span className="font-mono font-medium text-foreground">
              {statusCounts.contacted + statusCounts.replied}
            </span>{" "}
            active in outreach
          </div>
        </Card>
      </div>

      {/* Main Split: Top Priority Leads + Pipeline & Recent Runs */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Top Qualified Leads */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base">Top Qualified Leads</CardTitle>
              <CardDescription>Highest-scoring prospects ready for outreach or n8n AI pitch.</CardDescription>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => onNavigate("leads")}>
              View All
              <ArrowUpRight className="size-3.5" />
            </Button>
          </CardHeader>
          <Separator />
          <CardContent className="grid gap-2.5">
            {topLeads.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground space-y-3">
                <p>No leads discovered yet.</p>
                <Button type="button" size="sm" onClick={() => onNavigate("scraper")}>
                  Run First Discovery
                </Button>
              </div>
            ) : (
              topLeads.map((lead) => (
                <Link
                  key={lead.id}
                  href={`/leads/${lead.id}`}
                  className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-card/50 px-4 py-3 transition-all hover:border-primary/50 hover:bg-accent/30"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold group-hover:text-primary transition-colors">
                        {lead.band_name}
                      </span>
                      {lead.pitch_angle === "upgrade_site" ? (
                        <Badge variant="amber" className="text-[10px]">
                          Upgrade Site
                        </Badge>
                      ) : lead.pitch_angle === "new_site" ? (
                        <Badge variant="emerald" className="text-[10px]">
                          New Site
                        </Badge>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground font-mono">
                      {lead.email ? (
                        <span className="inline-flex items-center gap-1 truncate">
                          <Mail className="size-3 text-primary/80" />
                          {lead.email}
                        </span>
                      ) : lead.whatsapp ? (
                        <span className="inline-flex items-center gap-1">
                          <MessageCircle className="size-3 text-emerald-500" />
                          {lead.whatsapp}
                        </span>
                      ) : lead.website_url ? (
                        <span className="inline-flex items-center gap-1 truncate">
                          <Globe className="size-3" />
                          {lead.website_url}
                        </span>
                      ) : (
                        <span>No direct contact</span>
                      )}
                      <span>{lead.yt_subs.toLocaleString()} subs</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant={lead.qualification_score >= 55 ? "amber" : "secondary"} className="font-mono">
                      {lead.qualification_score}
                    </Badge>
                    <ArrowUpRight className="size-4 text-muted-foreground opacity-60 group-hover:opacity-100 group-hover:text-primary" />
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        {/* Right Column: Pipeline Funnel + Recent Scrape Runs */}
        <div className="grid gap-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <TrendingUp className="size-4 text-primary" />
                Outreach Pipeline
              </CardTitle>
              <CardDescription>Distribution across conversion stages.</CardDescription>
            </CardHeader>
            <Separator />
            <CardContent className="grid gap-3.5 text-xs">
              {(
                [
                  ["Not Converted", statusCounts.not_converted, "bg-muted-foreground/50"],
                  ["Contacted", statusCounts.contacted, "bg-blue-500"],
                  ["Replied", statusCounts.replied, "bg-amber-500"],
                  ["Converted Clients", statusCounts.converted, "bg-emerald-500"],
                ] as const
              ).map(([label, count, barClass]) => {
                const pct = totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0;
                return (
                  <div key={label} className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{label}</span>
                      <span className="font-mono text-muted-foreground">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div className={`h-full rounded-full ${barClass}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <History className="size-4 text-primary" />
                  Recent Runs
                </CardTitle>
                <CardDescription>Latest discovery &amp; audit executions.</CardDescription>
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => onNavigate("history")}>
                History
              </Button>
            </CardHeader>
            <Separator />
            <CardContent className="grid gap-2.5">
              {recentRuns.length === 0 ? (
                <p className="text-xs text-muted-foreground">No discovery runs recorded yet.</p>
              ) : (
                recentRuns.map((run) => (
                  <div
                    key={run.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{run.display_name}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {run.created_at.slice(0, 10)} · {run.city}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={run.mode === "live" ? "emerald" : "outline"} className="text-[10px]">
                        {run.mode === "live" ? "Live" : "Dry-Run"}
                      </Badge>
                      <span className="font-mono font-semibold">{run.leads_found} leads</span>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
