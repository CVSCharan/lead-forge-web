"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, Calendar, Database, History, Play, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { ScrapeRun } from "@/lib/storage";

interface HistoryViewProps {
  runs: ScrapeRun[];
  onOpenResults: (runId: string) => void;
  onRerunConfig: (run: ScrapeRun) => void;
  onNewScrape: () => void;
}

export function HistoryView({ runs, onOpenResults, onRerunConfig, onNewScrape }: HistoryViewProps) {
  const [search, setSearch] = useState("");
  const [modeFilter, setModeFilter] = useState<"all" | "live" | "dry_run">("all");
  const [selectedRun, setSelectedRun] = useState<ScrapeRun | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return runs.filter((r) => {
      if (modeFilter !== "all" && r.mode !== modeFilter) return false;
      if (!q) return true;
      return (
        r.display_name.toLowerCase().includes(q) ||
        r.city.toLowerCase().includes(q) ||
        r.niche_id.toLowerCase().includes(q) ||
        r.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [runs, search, modeFilter]);

  if (runs.length === 0) {
    return (
      <Card className="border-dashed p-10 text-center text-sm text-muted-foreground space-y-3">
        <p className="font-semibold text-foreground">No scrape history yet</p>
        <p className="text-xs text-muted-foreground">Run a discovery scrape to track quota, leads found, and parameters.</p>
        <Button type="button" size="sm" onClick={onNewScrape}>
          <Play className="size-3.5" />
          Run Your First Search
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="h-9 pl-8"
              placeholder="Filter history by niche, city, or keyword..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <Select value={modeFilter} onValueChange={(v) => setModeFilter(v as "all" | "live" | "dry_run")}>
            <SelectTrigger className="h-9 w-[140px]">
              <SelectValue placeholder="All Modes" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Modes</SelectItem>
              <SelectItem value="live">Live Runs</SelectItem>
              <SelectItem value="dry_run">Dry-Run</SelectItem>
            </SelectContent>
          </Select>

          <Button type="button" size="sm" className="h-9 ml-auto" onClick={onNewScrape}>
            <Play className="size-3.5" />
            New Scrape
          </Button>
        </div>
      </Card>

      <div className="flex items-center justify-between px-1 text-xs text-muted-foreground">
        <span>
          Showing <span className="font-mono font-semibold text-foreground">{filtered.length}</span> of{" "}
          <span className="font-mono font-semibold text-foreground">{runs.length}</span> scrape runs
        </span>
        <span>Click any run card for details or to re-run</span>
      </div>

      {filtered.length === 0 ? (
        <Card className="border-dashed p-10 text-center text-sm text-muted-foreground">
          No runs match your current filters.
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((run) => (
            <button
              key={run.id}
              type="button"
              onClick={() => setSelectedRun(run)}
              className="group text-left rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Card className="h-full justify-between gap-3 p-4 transition-all group-hover:border-primary/60 group-hover:bg-accent/25 group-hover:shadow-md">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <History className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold group-hover:text-primary transition-colors">
                          {run.display_name}
                        </div>
                        <div className="truncate text-xs text-muted-foreground">{run.city || run.niche_id}</div>
                      </div>
                    </div>
                    <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-hover:text-primary" />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={run.mode === "live" ? "emerald" : "outline"} className="text-[11px]">
                      {run.mode === "live" ? "Live" : "Dry-Run"}
                    </Badge>
                    <Badge variant="secondary" className="font-mono text-[11px]">
                      {run.leads_found} leads
                    </Badge>
                    <Badge variant="outline" className="font-mono text-[11px]">
                      {run.quota_used}u quota
                    </Badge>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-border/50 pt-2 text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1 font-mono">
                    <Calendar className="size-3" />
                    {run.created_at.slice(0, 16).replace("T", " ")}
                  </span>
                  <span className="group-hover:text-primary transition-colors">Inspect</span>
                </div>
              </Card>
            </button>
          ))}
        </div>
      )}

      <Dialog open={Boolean(selectedRun)} onOpenChange={(open) => !open && setSelectedRun(null)}>
        {selectedRun && (
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-base">
                <History className="size-4 text-primary" />
                {selectedRun.display_name}
              </DialogTitle>
              <DialogDescription>
                {selectedRun.city || selectedRun.niche_id} · {selectedRun.created_at.slice(0, 16).replace("T", " ")} UTC
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-3 text-xs">
              <div className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-muted/30 p-3 text-center">
                <div>
                  <div className="text-muted-foreground">Mode</div>
                  <div className="mt-0.5 font-semibold">{selectedRun.mode === "live" ? "Live" : "Dry-Run"}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Leads</div>
                  <div className="mt-0.5 font-mono font-semibold">{selectedRun.leads_found}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Quota</div>
                  <div className="mt-0.5 font-mono font-semibold">{selectedRun.quota_used}u</div>
                </div>
              </div>

              {selectedRun.keywords.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-medium text-muted-foreground">Keywords Used</div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedRun.keywords.map((k) => (
                      <Badge key={k} variant="outline" className="text-[11px] font-normal">
                        {k}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <DialogFooter className="gap-2 sm:justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  onRerunConfig(selectedRun);
                  setSelectedRun(null);
                }}
              >
                <Play className="size-3.5" />
                Load into Scraper
              </Button>
              {selectedRun.mode === "live" && (
                <Button
                  type="button"
                  onClick={() => {
                    onOpenResults(selectedRun.id);
                    setSelectedRun(null);
                  }}
                >
                  <Database className="size-3.5" />
                  View Leads
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
