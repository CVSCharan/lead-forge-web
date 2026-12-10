"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, ScrollText, Search, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

interface AuditEvent {
  id: string;
  created_at: string;
  event: string;
  actor: string;
  severity: "info" | "warn" | "error";
  summary: string;
}

interface AuditLogsViewProps {
  isDemo: boolean;
}

export function AuditLogsView({ isDemo }: AuditLogsViewProps) {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(!isDemo);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState<"all" | "info" | "warn" | "error">("all");
  const [categoryFilter, setCategoryFilter] = useState<"all" | "alerts">("all");

  const loadEvents = useCallback(async () => {
    if (isDemo) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/audit-logs?limit=150", { cache: "no-store" });
      const data = (await res.json()) as { ok?: boolean; events?: AuditEvent[]; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Failed to load audit logs.");
        return;
      }
      setEvents(data.events ?? []);
    } catch {
      setError("Network error while loading audit logs.");
    } finally {
      setLoading(false);
    }
  }, [isDemo]);

  useEffect(() => {
    if (isDemo) return;
    const timer = setTimeout(() => {
      void loadEvents();
    }, 0);
    return () => clearTimeout(timer);
  }, [isDemo, loadEvents]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      if (categoryFilter === "alerts" && !ev.event.startsWith("alert.")) return false;
      if (severityFilter !== "all" && ev.severity !== severityFilter) return false;
      if (!q) return true;
      return (
        ev.event.toLowerCase().includes(q) ||
        ev.actor.toLowerCase().includes(q) ||
        ev.summary.toLowerCase().includes(q)
      );
    });
  }, [events, search, severityFilter, categoryFilter]);

  if (isDemo) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldAlert className="size-4 text-amber-500" />
            Admin Role Required
          </CardTitle>
          <CardDescription>
            Audit logs contain operational security events, actor emails, and error traces, and are restricted to
            Workspace Admins.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <ScrollText className="size-4 text-primary" />
              Workspace Audit Logs
            </CardTitle>
            <CardDescription>
              Real-time security, authentication, scrape, pitch, and client error events ({filtered.length} shown).
            </CardDescription>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => void loadEvents()} disabled={loading}>
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </CardHeader>
        <Separator />
        <CardContent className="space-y-4 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={categoryFilter === "all" ? "default" : "outline"}
              onClick={() => setCategoryFilter("all")}
            >
              All Events
            </Button>
            <Button
              type="button"
              size="sm"
              variant={categoryFilter === "alerts" ? "default" : "outline"}
              onClick={() => setCategoryFilter("alerts")}
            >
              Telegram Alerts Only
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-12">
            <div className="relative sm:col-span-8">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by event, actor email, or summary..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="sm:col-span-4">
              <Select
                value={severityFilter}
                onValueChange={(val) => setSeverityFilter(val as "all" | "info" | "warn" | "error")}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Severities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Severities</SelectItem>
                  <SelectItem value="info">Info</SelectItem>
                  <SelectItem value="warn">Warning</SelectItem>
                  <SelectItem value="error">Error</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </div>
          )}

          {loading && events.length === 0 ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="flex flex-col gap-2 rounded-xl border border-border bg-card/60 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2">
                      <Skeleton className="h-4 w-12 rounded-full" />
                      <Skeleton className="h-3.5 w-32" />
                      <Skeleton className="h-3 w-28" />
                    </div>
                    <Skeleton className="h-3 w-64" />
                  </div>
                  <Skeleton className="h-3 w-32 shrink-0" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No audit events match your current filters.
            </div>
          ) : (
            <div className="space-y-2">
              {filtered.map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-col gap-2 rounded-xl border border-border bg-card/60 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          ev.severity === "error"
                            ? "destructive"
                            : ev.severity === "warn"
                              ? "amber"
                              : "secondary"
                        }
                        className="text-[10px] uppercase"
                      >
                        {ev.severity}
                      </Badge>
                      <code className="font-mono text-xs font-semibold text-foreground">{ev.event}</code>
                      <span className="text-xs text-muted-foreground">by {ev.actor}</span>
                    </div>
                    <p className="text-xs text-muted-foreground break-words">{ev.summary}</p>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                    {ev.created_at.slice(0, 19).replace("T", " ")} UTC
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
