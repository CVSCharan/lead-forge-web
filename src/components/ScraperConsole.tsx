"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpDown,
  ArrowUpRight,
  AtSign,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Code2,
  Download,
  ExternalLink,
  FileJson,
  Gauge,
  Globe,
  Hash,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  Mail,
  MapPin,
  MessageCircle,
  Play,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Terminal,
  User,
  Video,
  X,
} from "lucide-react";
import { AppShell, type NavSection, type ScraperSource } from "@/components/AppShell";
import { DashboardView } from "@/components/DashboardView";
import { TeamManagement } from "@/components/TeamManagement";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type { UserRole } from "@/lib/auth";
import type { BrandKit } from "@/lib/brandkits";
import type { EnvStatus } from "@/lib/env";
import type { LeadStatus, ScrapeRun, StoredLead } from "@/lib/storage";

export interface NicheProfile {
  version: string;
  niche_id: string;
  display_name: string;
  location: { city: string; region?: string; country: string };
  keywords: string[];
  hashtags?: string[];
  platforms: {
    youtube: boolean;
    google_search: boolean;
    ig_hashtag: boolean;
    google_maps: boolean;
  };
  caps: {
    max_youtube_searches: number;
    max_posts_per_hashtag: number;
    max_apify_profiles: number;
    max_run_spend_usd: number;
    dry_run: boolean;
  };
  qualification_rubric: {
    min_score_to_enrich: number;
    weights: {
      reachability: number;
      activity: number;
      website_gap: number;
      reach_band: number;
      budget_signal: number;
    };
    reach_band: { min: number; max: number };
    active_within_days?: number;
  };
  budget_signal_rules: {
    signal: string;
    points: number;
    detect: string;
    pattern: string;
  }[];
  theme_presets: string[];
  compliance?: {
    mode: string;
    data_retention_days?: number;
  };
}

interface ScraperConsoleProps {
  initialProfiles: NicheProfile[];
  initialLeads: StoredLead[];
  initialRuns: ScrapeRun[];
  sampleKits?: BrandKit[];
  envStatus: EnvStatus;
  role: UserRole;
}

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "custom-niche"
  );
}

function formatStatusLabel(status: LeadStatus): string {
  switch (status) {
    case "not_converted":
      return "Not Converted";
    case "contacted":
      return "Contacted";
    case "replied":
      return "Replied";
    case "converted":
      return "Converted";
    case "archived":
      return "Archived";
  }
}

function downloadBlob(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ScraperConsole({
  initialProfiles,
  initialLeads,
  initialRuns,
  envStatus,
  role,
}: ScraperConsoleProps) {
  const isDemo = role === "demo";
  const defaultProfile =
    initialProfiles.find((p) => p.niche_id === "music-bands-hyderabad") ?? initialProfiles[0];

  const [nav, setNav] = useState<NavSection>("dashboard");
  const [scraperSource, setScraperSource] = useState<ScraperSource>("all");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    const source = params.get("source");
    queueMicrotask(() => {
      if (
        tab === "dashboard" ||
        tab === "scraper" ||
        tab === "leads" ||
        tab === "history" ||
        tab === "users" ||
        tab === "profile" ||
        tab === "settings"
      ) {
        setNav(tab);
      }
      if (
        source === "all" ||
        source === "youtube" ||
        source === "google_search" ||
        source === "instagram" ||
        source === "google_maps"
      ) {
        setScraperSource(source);
      }
    });
  }, []);
  const [selectedId, setSelectedId] = useState(defaultProfile?.niche_id ?? "custom");
  const [profile, setProfile] = useState<NicheProfile>(
    defaultProfile ?? {
      version: "1.0.0",
      niche_id: "music-bands-hyderabad",
      display_name: "Music Bands & Live Acts",
      location: { city: "Hyderabad", region: "Telangana", country: "India" },
      keywords: ["music band Hyderabad", "live band Hyderabad"],
      hashtags: ["hyderabadband", "hyderabadlivemusic"],
      platforms: { youtube: true, google_search: true, ig_hashtag: false, google_maps: false },
      caps: {
        max_youtube_searches: 15,
        max_posts_per_hashtag: 100,
        max_apify_profiles: 30,
        max_run_spend_usd: 1.5,
        dry_run: false,
      },
      qualification_rubric: {
        min_score_to_enrich: 55,
        weights: { reachability: 35, activity: 20, website_gap: 15, reach_band: 15, budget_signal: 15 },
        reach_band: { min: 1000, max: 100000 },
        active_within_days: 60,
      },
      budget_signal_rules: [
        { signal: "wedding_corporate_page", points: 6, detect: "regex", pattern: "(wedding|corporate)" },
      ],
      theme_presets: ["dark_stage", "minimal_editorial", "vibrant_studio"],
      compliance: { mode: "personal_research", data_retention_days: 90 },
    }
  );

  // Scraper state
  const [keywordInput, setKeywordInput] = useState("");
  const [hashtagInput, setHashtagInput] = useState("");
  const [youtubeApiKey, setYoutubeApiKey] = useState("");
  const [serpApiKey, setSerpApiKey] = useState("");
  const [apifyToken, setApifyToken] = useState("");
  const [geminiKey, setGeminiKey] = useState("");
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState("");
  const [runError, setRunError] = useState("");
  const [lastRunId, setLastRunId] = useState<string | null>(null);

  // Leads & History state
  const [leads, setLeads] = useState<StoredLead[]>(initialLeads);
  const [runs, setRuns] = useState<ScrapeRun[]>(initialRuns);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Global Workspace Filters (persisted across / <-> /leads/[id])
  const { leadsFilters, setLeadsFilters, resetLeadsFilters } = useWorkspace();
  const searchFilter = leadsFilters.search;
  const statusFilter = leadsFilters.status;
  const sortBy = leadsFilters.sortBy;
  const page = leadsFilters.page;

  const setSearchFilter = (search: string) => setLeadsFilters({ search });
  const setStatusFilter = (status: string) => setLeadsFilters({ status });
  const setSortBy = (sortBy: "score_desc" | "score_asc" | "subs_desc" | "newest") => setLeadsFilters({ sortBy });
  const setPage = (next: number | ((prev: number) => number)) =>
    setLeadsFilters({ page: typeof next === "function" ? next(leadsFilters.page) : next });

  const [runFilter, setRunFilter] = useState<string>("all");
  const [contactFilter, setContactFilter] = useState<string>("all");
  const [pitchFilter, setPitchFilter] = useState<string>("all");
  const [websiteGapOnly, setWebsiteGapOnly] = useState(false);
  const [minScoreFilter, setMinScoreFilter] = useState("");
  const [maxScoreFilter, setMaxScoreFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const PAGE_SIZE = 24;

  // Manual "+ Add Lead" Dialog state
  const [addLeadOpen, setAddLeadOpen] = useState(false);
  const [newLeadName, setNewLeadName] = useState("");
  const [newLeadCity, setNewLeadCity] = useState("");
  const [newLeadEmail, setNewLeadEmail] = useState("");
  const [newLeadWa, setNewLeadWa] = useState("");
  const [newLeadIg, setNewLeadIg] = useState("");
  const [newLeadSite, setNewLeadSite] = useState("");
  const [addingLead, setAddingLead] = useState(false);

  async function handleAddManualLead(e: React.FormEvent) {
    e.preventDefault();
    if (!newLeadName.trim()) return;
    setAddingLead(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          band_name: newLeadName,
          city: newLeadCity || profile.location.city,
          niche_id: profile.niche_id,
          email: newLeadEmail,
          whatsapp: newLeadWa,
          ig_handle: newLeadIg,
          website_url: newLeadSite,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; lead?: StoredLead };
      if (res.ok && data.ok && data.lead) {
        setLeads((prev) => [data.lead!, ...prev]);
        setNewLeadName("");
        setNewLeadCity("");
        setNewLeadEmail("");
        setNewLeadWa("");
        setNewLeadIg("");
        setNewLeadSite("");
        setAddLeadOpen(false);
      }
    } finally {
      setAddingLead(false);
    }
  }

  // Lead Details Dialog state
  const [activeLead, setActiveLead] = useState<StoredLead | null>(null);
  const [editStatus, setEditStatus] = useState<LeadStatus>("not_converted");
  const [editFollowUp, setEditFollowUp] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editDomain, setEditDomain] = useState("");
  const [editVenues, setEditVenues] = useState("");
  const [editTestimonials, setEditTestimonials] = useState("");
  const [savingLead, setSavingLead] = useState(false);

  // Theme is managed by AppShell

  const weightsSum = useMemo(() => {
    const w = profile.qualification_rubric.weights;
    return w.reachability + w.activity + w.website_gap + w.reach_band + w.budget_signal;
  }, [profile]);

  const projectedQuota = useMemo(() => {
    if (!profile.platforms.youtube) return 0;
    const searches = Math.min(profile.keywords.length, profile.caps.max_youtube_searches);
    return searches * 100;
  }, [profile]);

  function handlePresetChange(nicheId: string) {
    setSelectedId(nicheId);
    const found = initialProfiles.find((p) => p.niche_id === nicheId);
    if (found) setProfile(JSON.parse(JSON.stringify(found)));
  }

  function updateNicheName(display_name: string) {
    setProfile({
      ...profile,
      display_name,
      niche_id: slugify(`${display_name} ${profile.location.city}`),
    });
  }

  function updateLocation(field: "city" | "region" | "country", value: string) {
    const nextLoc = { ...profile.location, [field]: value };
    setProfile({
      ...profile,
      location: nextLoc,
      niche_id: slugify(`${profile.display_name} ${nextLoc.city}`),
    });
  }

  function addKeyword() {
    const val = keywordInput.trim();
    if (!val || profile.keywords.includes(val)) return;
    setProfile({ ...profile, keywords: [...profile.keywords, val] });
    setKeywordInput("");
  }

  function removeKeyword(kw: string) {
    if (profile.keywords.length <= 1) return;
    setProfile({ ...profile, keywords: profile.keywords.filter((k) => k !== kw) });
  }

  function addHashtag() {
    const val = hashtagInput.trim().replace(/^#/, "");
    if (!val) return;
    const current = profile.hashtags ?? [];
    if (current.includes(val)) return;
    setProfile({ ...profile, hashtags: [...current, val] });
    setHashtagInput("");
  }

  function removeHashtag(tag: string) {
    setProfile({ ...profile, hashtags: (profile.hashtags ?? []).filter((t) => t !== tag) });
  }

  async function executeScrape(dryRun: boolean) {
    if (weightsSum !== 100) {
      setRunError(`Qualification weights must sum to 100 (currently ${weightsSum}).`);
      return;
    }
    setRunning(true);
    setRunError("");
    setLastRunId(null);
    setLogs(dryRun ? "Running quota dry-run..." : "Executing YouTube discovery engine...");

    try {
      const res = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile, dryRun, youtubeApiKey }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        runId?: string;
        stdout?: string;
        stderr?: string;
        leads?: StoredLead[];
        runs?: ScrapeRun[];
        error?: string;
      };

      const combined = [data.stderr, data.stdout].filter(Boolean).join("\n").trim();
      setLogs(combined || (data.ok ? "Completed." : ""));

      if (!res.ok || !data.ok) {
        setRunError(data.error || "Scrape failed.");
        return;
      }

      if (data.runs) setRuns(data.runs);
      if (!dryRun && data.leads) {
        setLeads(data.leads);
        if (data.runId) setLastRunId(data.runId);
      }
    } catch (err) {
      setRunError(err instanceof Error ? err.message : "Network error.");
    } finally {
      setRunning(false);
    }
  }

  function openLeadDetails(lead: StoredLead) {
    setActiveLead(lead);
    setEditStatus(lead.status);
    setEditFollowUp(lead.follow_up_date || "");
    setEditNotes(lead.notes || "");
    setEditDomain(lead.client_details?.custom_domain || "");
    setEditVenues(lead.client_details?.past_venues || "");
    setEditTestimonials(lead.client_details?.testimonials || "");
  }

  async function saveLeadDetails() {
    if (!activeLead) return;
    setSavingLead(true);
    try {
      const res = await fetch("/api/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: activeLead.id,
          status: editStatus,
          follow_up_date: editFollowUp,
          notes: editNotes,
          client_details: {
            custom_domain: editDomain,
            past_venues: editVenues,
            testimonials: editTestimonials,
          },
        }),
      });
      const data = (await res.json()) as { ok?: boolean; lead?: StoredLead };
      if (res.ok && data.ok && data.lead) {
        setLeads((prev) => prev.map((l) => (l.id === data.lead!.id ? data.lead! : l)));
        setActiveLead(data.lead);
      }
    } finally {
      setSavingLead(false);
    }
  }

  async function bulkUpdateStatus(status: LeadStatus) {
    if (selectedIds.length === 0) return;
    const res = await fetch("/api/leads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: selectedIds, status }),
    });
    const data = (await res.json()) as { ok?: boolean; updated?: StoredLead[] };
    if (res.ok && data.ok && data.updated) {
      const map = new Map(data.updated.map((u) => [u.id, u]));
      setLeads((prev) => prev.map((l) => map.get(l.id) ?? l));
      setSelectedIds([]);
    }
  }

  function resetFilters() {
    resetLeadsFilters();
    setRunFilter("all");
    setContactFilter("all");
    setPitchFilter("all");
    setWebsiteGapOnly(false);
    setMinScoreFilter("");
    setMaxScoreFilter("");
    setDateFrom("");
    setDateTo("");
  }

  const filteredLeads = useMemo(() => {
    const minS = minScoreFilter ? Number(minScoreFilter) : 0;
    const maxS = maxScoreFilter ? Number(maxScoreFilter) : 100;

    const list = leads.filter((l) => {
      if (l.qualification_score < minS || l.qualification_score > maxS) return false;
      if (statusFilter !== "all" && l.status !== statusFilter) return false;
      if (runFilter !== "all" && l.run_id !== runFilter) return false;
      if (pitchFilter !== "all" && l.pitch_angle !== pitchFilter) return false;
      if (websiteGapOnly && !l.has_link_in_bio) return false;

      if (contactFilter === "any" && !(l.email || l.whatsapp || l.ig_handle)) return false;
      if (contactFilter === "email" && !l.email) return false;
      if (contactFilter === "whatsapp" && !l.whatsapp) return false;
      if (contactFilter === "instagram" && !l.ig_handle) return false;

      if (dateFrom) {
        const d = l.created_at.slice(0, 10);
        if (d < dateFrom) return false;
      }
      if (dateTo) {
        const d = l.created_at.slice(0, 10);
        if (d > dateTo) return false;
      }

      if (searchFilter.trim()) {
        const q = searchFilter.toLowerCase();
        const hit =
          l.band_name.toLowerCase().includes(q) ||
          l.ig_handle.toLowerCase().includes(q) ||
          l.email.toLowerCase().includes(q) ||
          l.whatsapp.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === "score_asc") return a.qualification_score - b.qualification_score;
      if (sortBy === "subs_desc") return b.yt_subs - a.yt_subs;
      if (sortBy === "newest") return b.created_at.localeCompare(a.created_at);
      return b.qualification_score - a.qualification_score;
    });

    return list;
  }, [
    leads,
    minScoreFilter,
    maxScoreFilter,
    statusFilter,
    runFilter,
    pitchFilter,
    websiteGapOnly,
    contactFilter,
    dateFrom,
    dateTo,
    searchFilter,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedLeads = useMemo(
    () => filteredLeads.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredLeads, safePage]
  );

  function exportCsv() {
    const headers = [
      "band_name",
      "status",
      "qualification_score",
      "ig_handle",
      "email",
      "whatsapp",
      "yt_subs",
      "has_link_in_bio",
      "city",
      "niche_id",
      "follow_up_date",
      "notes",
      "custom_domain",
      "created_at",
    ];
    const esc = (v: unknown) => {
      const s = String(v ?? "");
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const rows = filteredLeads.map((l) =>
      [
        l.band_name,
        l.status,
        l.qualification_score,
        l.ig_handle,
        l.email,
        l.whatsapp,
        l.yt_subs,
        l.has_link_in_bio,
        l.city,
        l.niche_id,
        l.follow_up_date,
        l.notes,
        l.client_details?.custom_domain ?? "",
        l.created_at,
      ]
        .map(esc)
        .join(",")
    );
    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    downloadBlob(`lead-forge-export-${new Date().toISOString().slice(0, 10)}.csv`, csv, "text/csv;charset=utf-8;");
  }

  function exportJson() {
    downloadBlob(
      `lead-forge-export-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(filteredLeads, null, 2),
      "application/json"
    );
  }

  const reachableCount = useMemo(
    () => leads.filter((l) => l.email || l.whatsapp || l.ig_handle).length,
    [leads]
  );

  const convertedCount = useMemo(() => leads.filter((l) => l.status === "converted").length, [leads]);

  return (
    <AppShell
      activeNav={nav}
      onSelectNav={setNav}
      activeScraperSource={scraperSource}
      onSelectScraperSource={setScraperSource}
      role={role}
      leadsCount={leads.length}
      runsCount={runs.length}
      headerLeft={
        <h1 className="truncate text-sm sm:text-base font-semibold" style={{ fontFamily: "var(--font-display)" }}>
          {nav === "dashboard"
            ? "Dashboard"
            : nav === "scraper"
              ? scraperSource === "youtube"
                ? "Scraper · YouTube"
                : scraperSource === "google_search"
                  ? "Scraper · Google Search"
                  : scraperSource === "instagram"
                    ? "Scraper · Instagram"
                    : scraperSource === "google_maps"
                      ? "Scraper · Google Maps"
                      : "New Discovery Scrape"
              : nav === "leads"
                ? "Leads CRM"
                : nav === "history"
                  ? "Previous Searches"
                  : nav === "users"
                    ? "Team & Users"
                    : nav === "profile"
                      ? "Account & Workspace"
                      : "Settings & API Keys"}
        </h1>
      }
      headerRight={
        nav === "scraper" ? (
          <>
            <Badge variant="amber" className="hidden lg:inline-flex">
              {profile.display_name} · {profile.location.city}
            </Badge>
            <Badge variant="outline" className="hidden font-mono sm:inline-flex">
              <Gauge className="size-3 text-primary" />
              {projectedQuota.toLocaleString()} / 10,000u
            </Badge>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Code2 className="size-3.5" />
                  JSON
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Active NicheProfile JSON</DialogTitle>
                  <DialogDescription>
                    Auto-generated configuration passed to <code>lead-forge-engine/run_discovery.py</code>.
                  </DialogDescription>
                </DialogHeader>
                <pre className="max-h-96 overflow-auto rounded-xl border border-border bg-muted p-4 font-mono text-xs">
                  {JSON.stringify(profile, null, 2)}
                </pre>
              </DialogContent>
            </Dialog>
          </>
        ) : (
          <Button type="button" variant="outline" size="sm" onClick={() => setNav("scraper")}>
            <Play className="size-3.5 text-primary" />
            New Scrape
          </Button>
        )
      }
    >
          {/* 0. DASHBOARD OVERVIEW */}
          {nav === "dashboard" && (
            <DashboardView leads={leads} runs={runs} role={role} onNavigate={setNav} />
          )}

          {/* 1. SCRAPER */}
          {nav === "scraper" && (
            <div className="grid gap-6 lg:grid-cols-12 items-start">
              <div className="flex flex-col gap-5 lg:col-span-7">
                <Card>
                  <CardHeader className="flex-row flex-wrap items-start justify-between gap-4">
                    <div>
                      <CardTitle className="text-base">Who &amp; Where</CardTitle>
                      <CardDescription>Enter any business type &amp; city, or load a previous search.</CardDescription>
                    </div>
                    {initialProfiles.length > 0 && (
                      <div className="w-full sm:w-56">
                        <Select value={selectedId} onValueChange={handlePresetChange}>
                          <SelectTrigger>
                            <SelectValue placeholder="Load previous search" />
                          </SelectTrigger>
                          <SelectContent>
                            {initialProfiles.map((p) => (
                              <SelectItem key={p.niche_id} value={p.niche_id}>
                                {p.display_name} · {p.location.city}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </CardHeader>
                  <Separator />
                  <CardContent className="grid gap-4">
                    <div className="grid gap-2">
                      <Label>Business Type / Niche</Label>
                      <Input
                        placeholder="e.g. Music Bands, Wedding Photographers, Cafes"
                        value={profile.display_name}
                        onChange={(e) => updateNicheName(e.target.value)}
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="grid gap-1.5">
                        <Label>City</Label>
                        <Input
                          value={profile.location.city}
                          onChange={(e) => updateLocation("city", e.target.value)}
                        />
                      </div>
                      <div className="grid gap-1.5">
                        <Label>State / Region</Label>
                        <Input
                          value={profile.location.region ?? ""}
                          onChange={(e) => updateLocation("region", e.target.value)}
                        />
                      </div>
                      <div className="grid gap-1.5">
                        <Label>Country</Label>
                        <Input
                          value={profile.location.country}
                          onChange={(e) => updateLocation("country", e.target.value)}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <div className={`grid gap-3 ${scraperSource !== "all" ? "order-first" : ""}`}>
                  <div className="flex items-center justify-between px-1">
                    <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {scraperSource === "all" ? "Data Sources (Enable to configure)" : "Focused Source Configuration"}
                    </div>
                    {scraperSource !== "all" && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        onClick={() => setScraperSource("all")}
                      >
                        Show All Sources
                      </Button>
                    )}
                  </div>

                  {/* YouTube */}
                  {(scraperSource === "all" || scraperSource === "youtube") && (
                  <Card className={`p-4 gap-4 transition-colors ${profile.platforms.youtube ? "border-primary/40 bg-primary/[0.02]" : ""}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex size-9 items-center justify-center rounded-lg bg-red-500/10 text-red-500">
                          <Video className="size-4" />
                        </div>
                        <div>
                          <div className="text-sm font-semibold">YouTube Data API v3</div>
                          <div className="text-xs text-muted-foreground">
                            Parses channel &amp; last 10 video descriptions for emails, WhatsApp, &amp; IG
                          </div>
                        </div>
                      </div>
                      <Switch
                        checked={profile.platforms.youtube}
                        onCheckedChange={(checked) =>
                          setProfile({ ...profile, platforms: { ...profile.platforms, youtube: checked } })
                        }
                      />
                    </div>
                    {profile.platforms.youtube && (
                      <>
                        <Separator />
                        <div className="grid gap-3">
                          <Label>Search Queries ({profile.keywords.length})</Label>
                          <div className="flex flex-wrap gap-1.5">
                            {profile.keywords.map((kw) => (
                              <Badge key={kw} variant="secondary" className="gap-1 py-1 pr-1.5 pl-2.5">
                                <span>{kw}</span>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="size-4 rounded-full p-0"
                                  onClick={() => removeKeyword(kw)}
                                >
                                  <X className="size-3" />
                                </Button>
                              </Badge>
                            ))}
                          </div>
                          <div className="flex gap-2">
                            <Input
                              placeholder="Add search query..."
                              value={keywordInput}
                              onChange={(e) => setKeywordInput(e.target.value)}
                              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addKeyword())}
                            />
                            <Button type="button" variant="secondary" onClick={addKeyword}>
                              <Plus className="size-4" />
                              Add
                            </Button>
                          </div>
                        </div>
                      </>
                    )}
                  </Card>
                  )}

                  {/* Google Search */}
                  {(scraperSource === "all" || scraperSource === "google_search") && (
                  <Card className={`p-4 gap-3 transition-colors ${profile.platforms.google_search ? "border-primary/40 bg-primary/[0.02]" : ""}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex size-9 items-center justify-center rounded-lg bg-blue-500/10 text-blue-500">
                          <Search className="size-4" />
                        </div>
                        <div>
                          <div className="text-sm font-semibold">Google Search (SerpApi)</div>
                          <div className="text-xs text-muted-foreground">
                            Finds public Instagram handles via Google index (250 free/mo)
                          </div>
                        </div>
                      </div>
                      <Switch
                        checked={profile.platforms.google_search}
                        onCheckedChange={(checked) =>
                          setProfile({ ...profile, platforms: { ...profile.platforms, google_search: checked } })
                        }
                      />
                    </div>
                    {profile.platforms.google_search && (
                      <div className="rounded-lg border border-border bg-muted/50 px-3 py-2 font-mono text-[11px] text-muted-foreground">
                        site:instagram.com &quot;{profile.location.city}&quot; &quot;{profile.keywords[0] ?? profile.display_name}&quot; (wa.me OR linktr.ee OR booking)
                      </div>
                    )}
                  </Card>
                  )}

                  {/* Instagram */}
                  {(scraperSource === "all" || scraperSource === "instagram") && (
                  <Card className={`p-4 gap-4 transition-colors ${profile.platforms.ig_hashtag ? "border-primary/40 bg-primary/[0.02]" : ""}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex size-9 items-center justify-center rounded-lg bg-pink-500/10 text-pink-500">
                          <AtSign className="size-4" />
                        </div>
                        <div>
                          <div className="text-sm font-semibold">Instagram Hashtags &amp; Profiles (Apify)</div>
                          <div className="text-xs text-muted-foreground">
                            Enriches shortlisted handles within \$5/mo free credit
                          </div>
                        </div>
                      </div>
                      <Switch
                        checked={profile.platforms.ig_hashtag}
                        onCheckedChange={(checked) =>
                          setProfile({ ...profile, platforms: { ...profile.platforms, ig_hashtag: checked } })
                        }
                      />
                    </div>
                    {profile.platforms.ig_hashtag && (
                      <>
                        <Separator />
                        <div className="grid gap-3">
                          <Label>
                            <Hash className="size-3.5 text-primary" />
                            Hashtags ({profile.hashtags?.length ?? 0})
                          </Label>
                          <div className="flex flex-wrap gap-1.5">
                            {(profile.hashtags ?? []).map((tag) => (
                              <Badge key={tag} variant="outline" className="gap-1 py-1 pr-1.5 pl-2.5">
                                <span>#{tag}</span>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="size-4 rounded-full p-0"
                                  onClick={() => removeHashtag(tag)}
                                >
                                  <X className="size-3" />
                                </Button>
                              </Badge>
                            ))}
                          </div>
                          <div className="flex gap-2">
                            <Input
                              placeholder="Add hashtag without #"
                              value={hashtagInput}
                              onChange={(e) => setHashtagInput(e.target.value)}
                              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addHashtag())}
                            />
                            <Button type="button" variant="secondary" onClick={addHashtag}>
                              <Plus className="size-4" />
                              Add
                            </Button>
                          </div>
                        </div>
                      </>
                    )}
                  </Card>
                  )}

                  {/* Google Maps */}
                  {(scraperSource === "all" || scraperSource === "google_maps") && (
                  <Card className={`p-4 transition-colors ${profile.platforms.google_maps ? "border-primary/40 bg-primary/[0.02]" : ""}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex size-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500">
                          <MapPin className="size-4" />
                        </div>
                        <div>
                          <div className="text-sm font-semibold">Google Maps</div>
                          <div className="text-xs text-muted-foreground">
                            Best for physical venues, cafes, studios, &amp; salons
                          </div>
                        </div>
                      </div>
                      <Switch
                        checked={profile.platforms.google_maps}
                        onCheckedChange={(checked) =>
                          setProfile({ ...profile, platforms: { ...profile.platforms, google_maps: checked } })
                        }
                      />
                    </div>
                  </Card>
                  )}
                </div>
              </div>

              {/* Right Column */}
              <div className="grid gap-5 lg:col-span-5 lg:sticky lg:top-6">
                <Card>
                  <CardHeader className="flex-row items-center justify-between">
                    <div>
                      <CardTitle className="text-base">Lead Ranking (100 pts)</CardTitle>
                      <CardDescription>Weights must total 100.</CardDescription>
                    </div>
                    <Badge variant={weightsSum === 100 ? "emerald" : "destructive"} className="font-mono">
                      {weightsSum} / 100
                    </Badge>
                  </CardHeader>
                  <Separator />
                  <CardContent className="grid gap-4">
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {(
                        [
                          ["reachability", "Contact"],
                          ["activity", "Active"],
                          ["website_gap", "No Site"],
                          ["reach_band", "Reach"],
                          ["budget_signal", "Budget"],
                        ] as const
                      ).map(([key, label]) => (
                        <div key={key} className="grid gap-1">
                          <Label className="text-[11px] text-muted-foreground">{label}</Label>
                          <Input
                            type="number"
                            className="font-mono text-center px-1"
                            value={profile.qualification_rubric.weights[key]}
                            onChange={(e) =>
                              setProfile({
                                ...profile,
                                qualification_rubric: {
                                  ...profile.qualification_rubric,
                                  weights: {
                                    ...profile.qualification_rubric.weights,
                                    [key]: Number(e.target.value),
                                  },
                                },
                              })
                            }
                          />
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="grid gap-1.5">
                        <Label>Min Score (0–100)</Label>
                        <Input
                          type="number"
                          value={profile.qualification_rubric.min_score_to_enrich}
                          onChange={(e) =>
                            setProfile({
                              ...profile,
                              qualification_rubric: {
                                ...profile.qualification_rubric,
                                min_score_to_enrich: Number(e.target.value),
                              },
                            })
                          }
                        />
                      </div>
                      <div className="grid gap-1.5">
                        <Label>Max Spend (USD)</Label>
                        <Input
                          type="number"
                          step="0.1"
                          value={profile.caps.max_run_spend_usd}
                          onChange={(e) =>
                            setProfile({
                              ...profile,
                              caps: { ...profile.caps, max_run_spend_usd: Number(e.target.value) },
                            })
                          }
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Run Discovery</CardTitle>
                    <CardDescription>Saves results &amp; run history automatically.</CardDescription>
                  </CardHeader>
                  <Separator />
                  <CardContent className="grid gap-4">
                    <div className="grid gap-1.5">
                      <div className="flex items-center justify-between">
                        <Label>
                          <KeyRound className="size-3.5 text-primary" />
                          YouTube API Key
                        </Label>
                        <Badge variant={envStatus.youtube || youtubeApiKey ? "emerald" : "outline"} className="text-[10px]">
                          {envStatus.youtube ? "Configured in .env" : youtubeApiKey ? "Session Override" : "Not in .env"}
                        </Badge>
                      </div>
                      <Input
                        type="password"
                        placeholder={envStatus.youtube ? "Using key from .env (optional override)" : "AIza... (or add to .env)"}
                        value={youtubeApiKey}
                        onChange={(e) => setYoutubeApiKey(e.target.value)}
                      />
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <Button type="button" variant="outline" disabled={running} onClick={() => executeScrape(true)}>
                        {running ? <Loader2 className="size-4 animate-spin" /> : <Terminal className="size-4" />}
                        Test Quota (Free)
                      </Button>
                      <Button type="button" disabled={running || isDemo} onClick={() => executeScrape(false)}>
                        {running ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
                        {isDemo ? "Live Scrape (Admin Only)" : "Start Live Scrape"}
                      </Button>
                    </div>

                    {lastRunId && (
                      <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs">
                        <span className="font-medium text-emerald-400">Scrape saved to Leads &amp; History!</span>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setRunFilter(lastRunId);
                            setNav("leads");
                          }}
                        >
                          View Leads
                          <ArrowUpRight className="size-3.5" />
                        </Button>
                      </div>
                    )}

                    {runError && (
                      <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 font-mono text-xs text-destructive whitespace-pre-wrap">
                        {runError}
                      </div>
                    )}

                    {logs && (
                      <pre className="max-h-52 overflow-auto rounded-xl border border-border bg-muted p-3 font-mono text-xs whitespace-pre-wrap">
                        {logs}
                      </pre>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* 2. LEADS CRM (COMPACT TOOLBAR + CLEAN CLICKABLE CARDS + PAGINATION) */}
          {nav === "leads" && (
            <div className="space-y-4">
              {isDemo && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs">
                  <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200">
                    <Lock className="size-3.5 shrink-0 text-amber-400" />
                    <span>
                      <strong>Demo Mode:</strong> Contact emails and WhatsApp numbers are masked (e.g.{" "}
                      <code>a***@domain.com</code>). Sign in as Admin to view full contacts, edit leads, and export.
                    </span>
                  </div>
                  <Button variant="outline" size="sm" className="h-7 text-xs" asChild>
                    <Link href="/login">
                      <LogIn className="size-3" />
                      Sign In as Admin
                    </Link>
                  </Button>
                </div>
              )}

              {/* Compact Inline KPI Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-2.5">
                  <span className="text-xs text-muted-foreground">Total Leads</span>
                  <span className="font-mono text-lg font-bold">{leads.length}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-2.5">
                  <span className="text-xs text-muted-foreground">Reachable</span>
                  <span className="font-mono text-lg font-bold">{reachableCount}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-2.5">
                  <span className="text-xs text-muted-foreground">Converted</span>
                  <span className="font-mono text-lg font-bold text-emerald-500">{convertedCount}</span>
                </div>
              </div>

              {/* Single-Row Toolbar */}
              <Card className="p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      className="pl-8 h-9"
                      placeholder="Search name, @ig, email, WhatsApp..."
                      value={searchFilter}
                      onChange={(e) => {
                        setSearchFilter(e.target.value);
                        setPage(1);
                      }}
                    />
                  </div>

                  <Select
                    value={statusFilter}
                    onValueChange={(v) => {
                      setStatusFilter(v);
                      setPage(1);
                    }}
                  >
                    <SelectTrigger className="w-[150px] h-9">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="not_converted">Not Converted</SelectItem>
                      <SelectItem value="contacted">Contacted</SelectItem>
                      <SelectItem value="replied">Replied</SelectItem>
                      <SelectItem value="converted">Converted</SelectItem>
                      <SelectItem value="archived">Archived</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select
                    value={sortBy}
                    onValueChange={(v) => {
                      setSortBy(v as typeof sortBy);
                      setPage(1);
                    }}
                  >
                    <SelectTrigger className="w-[165px] h-9">
                      <ArrowUpDown className="size-3.5 text-muted-foreground" />
                      <SelectValue placeholder="Sort by" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="score_desc">Highest Score</SelectItem>
                      <SelectItem value="score_asc">Lowest Score</SelectItem>
                      <SelectItem value="subs_desc">Most Subscribers</SelectItem>
                      <SelectItem value="newest">Newest First</SelectItem>
                    </SelectContent>
                  </Select>

                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm" className="h-9 gap-1.5">
                        <SlidersHorizontal className="size-3.5" />
                        Filters
                        {(runFilter !== "all" ||
                          contactFilter !== "all" ||
                          pitchFilter !== "all" ||
                          websiteGapOnly ||
                          minScoreFilter ||
                          maxScoreFilter ||
                          dateFrom ||
                          dateTo) && (
                          <Badge variant="amber" className="ml-0.5 px-1.5 py-0 text-[10px]">
                            Active
                          </Badge>
                        )}
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-lg">
                      <DialogHeader>
                        <DialogTitle>Filter Leads</DialogTitle>
                        <DialogDescription>
                          Narrow down leads by contact channel, score, pitch angle, scrape run, or date range.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-2">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="grid gap-1.5">
                            <Label>From Date</Label>
                            <Input
                              type="date"
                              value={dateFrom}
                              onChange={(e) => {
                                setDateFrom(e.target.value);
                                setPage(1);
                              }}
                            />
                          </div>
                          <div className="grid gap-1.5">
                            <Label>To Date</Label>
                            <Input
                              type="date"
                              value={dateTo}
                              onChange={(e) => {
                                setDateTo(e.target.value);
                                setPage(1);
                              }}
                            />
                          </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="grid gap-1.5">
                            <Label>Contact Reachability</Label>
                            <Select
                              value={contactFilter}
                              onValueChange={(v) => {
                                setContactFilter(v);
                                setPage(1);
                              }}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Leads</SelectItem>
                                <SelectItem value="any">Any Contact Info</SelectItem>
                                <SelectItem value="email">Has Email</SelectItem>
                                <SelectItem value="whatsapp">Has WhatsApp</SelectItem>
                                <SelectItem value="instagram">Has Instagram</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="grid gap-1.5">
                            <Label>Pitch Angle / Website</Label>
                            <Select
                              value={pitchFilter}
                              onValueChange={(v) => {
                                setPitchFilter(v);
                                setPage(1);
                              }}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Pitch Angles</SelectItem>
                                <SelectItem value="new_site">New Site Needed</SelectItem>
                                <SelectItem value="upgrade_site">Upgrade Existing Site</SelectItem>
                                <SelectItem value="low_priority">Good Site (Low Priority)</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div className="grid gap-1.5">
                          <Label>Scrape Run</Label>
                          <Select
                            value={runFilter}
                            onValueChange={(v) => {
                              setRunFilter(v);
                              setPage(1);
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="all">All Runs</SelectItem>
                              {runs
                                .filter((r) => r.mode === "live")
                                .map((r) => (
                                  <SelectItem key={r.id} value={r.id}>
                                    {r.created_at.slice(0, 10)} · {r.display_name} ({r.leads_found})
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="grid gap-1.5">
                          <Label>Score Range (Min – Max)</Label>
                          <div className="flex items-center gap-2">
                            <Input
                              type="number"
                              min={0}
                              max={100}
                              placeholder="0"
                              value={minScoreFilter}
                              onChange={(e) => {
                                setMinScoreFilter(e.target.value);
                                setPage(1);
                              }}
                            />
                            <span className="text-xs text-muted-foreground">–</span>
                            <Input
                              type="number"
                              min={0}
                              max={100}
                              placeholder="100"
                              value={maxScoreFilter}
                              onChange={(e) => {
                                setMaxScoreFilter(e.target.value);
                                setPage(1);
                              }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between rounded-xl border border-border px-3 py-2.5">
                          <div>
                            <Label className="text-xs font-medium">Bio-Link Only</Label>
                            <p className="text-[11px] text-muted-foreground">
                              Only leads using Linktree / Beacons / link-in-bio
                            </p>
                          </div>
                          <Switch
                            checked={websiteGapOnly}
                            onCheckedChange={(c) => {
                              setWebsiteGapOnly(c);
                              setPage(1);
                            }}
                          />
                        </div>

                        <div className="flex justify-end pt-1">
                          <Button variant="outline" size="sm" onClick={resetFilters}>
                            <RotateCcw className="size-3.5" />
                            Reset All Filters
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>

                  {(searchFilter ||
                    statusFilter !== "all" ||
                    runFilter !== "all" ||
                    contactFilter !== "all" ||
                    pitchFilter !== "all" ||
                    websiteGapOnly ||
                    minScoreFilter ||
                    maxScoreFilter ||
                    dateFrom ||
                    dateTo) && (
                    <Button variant="ghost" size="sm" className="h-9 px-2.5" onClick={resetFilters}>
                      <RotateCcw className="size-3.5" />
                      Reset
                    </Button>
                  )}

                  <div className="ml-auto flex items-center gap-2">
                    {!isDemo && (
                      <Dialog open={addLeadOpen} onOpenChange={setAddLeadOpen}>
                        <DialogTrigger asChild>
                          <Button size="sm" className="h-9">
                            <Plus className="size-3.5" />
                            Add Lead
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-md">
                          <DialogHeader>
                            <DialogTitle>Add Lead Manually</DialogTitle>
                            <DialogDescription>
                              Save a referral or Instagram prospect directly into your Lead Forge CRM.
                            </DialogDescription>
                          </DialogHeader>
                          <form onSubmit={handleAddManualLead} className="grid gap-3 pt-1">
                            <div className="grid gap-1.5">
                              <Label htmlFor="manual-name">Business / Band Name *</Label>
                              <Input
                                id="manual-name"
                                required
                                placeholder="e.g. Deccan Echo"
                                value={newLeadName}
                                onChange={(e) => setNewLeadName(e.target.value)}
                              />
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2">
                              <div className="grid gap-1.5">
                                <Label htmlFor="manual-city">City</Label>
                                <Input
                                  id="manual-city"
                                  placeholder="Hyderabad"
                                  value={newLeadCity}
                                  onChange={(e) => setNewLeadCity(e.target.value)}
                                />
                              </div>
                              <div className="grid gap-1.5">
                                <Label htmlFor="manual-ig">Instagram Handle</Label>
                                <Input
                                  id="manual-ig"
                                  placeholder="deccanecho"
                                  value={newLeadIg}
                                  onChange={(e) => setNewLeadIg(e.target.value)}
                                />
                              </div>
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2">
                              <div className="grid gap-1.5">
                                <Label htmlFor="manual-email">Email</Label>
                                <Input
                                  id="manual-email"
                                  type="email"
                                  placeholder="hello@band.in"
                                  value={newLeadEmail}
                                  onChange={(e) => setNewLeadEmail(e.target.value)}
                                />
                              </div>
                              <div className="grid gap-1.5">
                                <Label htmlFor="manual-wa">WhatsApp</Label>
                                <Input
                                  id="manual-wa"
                                  placeholder="+919876543210"
                                  value={newLeadWa}
                                  onChange={(e) => setNewLeadWa(e.target.value)}
                                />
                              </div>
                            </div>
                            <div className="grid gap-1.5">
                              <Label htmlFor="manual-site">Website / Link-in-Bio URL</Label>
                              <Input
                                id="manual-site"
                                placeholder="https://..."
                                value={newLeadSite}
                                onChange={(e) => setNewLeadSite(e.target.value)}
                              />
                            </div>
                            <Button type="submit" disabled={addingLead} className="w-full mt-1">
                              {addingLead ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                              Save Lead
                            </Button>
                          </form>
                        </DialogContent>
                      </Dialog>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-9"
                      disabled={filteredLeads.length === 0 || isDemo}
                      onClick={exportCsv}
                    >
                      <Download className="size-3.5" />
                      CSV
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-9"
                      disabled={filteredLeads.length === 0 || isDemo}
                      onClick={exportJson}
                    >
                      <FileJson className="size-3.5" />
                      JSON
                    </Button>
                  </div>
                </div>
              </Card>

              {/* Results Header */}
              <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
                <span>
                  {filteredLeads.length === 0
                    ? "0 leads matching filters"
                    : `Showing ${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(
                        safePage * PAGE_SIZE,
                        filteredLeads.length
                      )} of ${filteredLeads.length} leads`}
                </span>
                <span>Click any card to open full Lead Details</span>
              </div>

              {/* Clean Clickable Card Grid */}
              {filteredLeads.length === 0 ? (
                <Card className="border-dashed p-10 text-center text-sm text-muted-foreground space-y-3">
                  <p className="font-semibold text-foreground">No matching leads</p>
                  <p className="mx-auto max-w-md">
                    Adjust your filters or run a live discovery search to populate leads here.
                  </p>
                  <div>
                    <Button type="button" size="sm" onClick={() => setNav("scraper")}>
                      Go to Scraper
                    </Button>
                  </div>
                </Card>
              ) : (
                <>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                    {paginatedLeads.map((lead) => (
                      <Link
                        key={lead.id}
                        href={`/leads/${lead.id}`}
                        className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Card className="h-full justify-between gap-3 p-4 transition-all group-hover:border-primary/60 group-hover:bg-accent/25 group-hover:shadow-md">
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="truncate font-semibold text-sm group-hover:text-primary transition-colors">
                                  {lead.band_name}
                                </span>
                                <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-hover:text-primary" />
                              </div>
                              <Badge
                                variant={lead.qualification_score >= 55 ? "amber" : "secondary"}
                                className="shrink-0 font-mono text-xs"
                              >
                                {lead.qualification_score}
                              </Badge>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge variant={lead.status === "converted" ? "emerald" : "outline"} className="text-[11px]">
                                {formatStatusLabel(lead.status)}
                              </Badge>
                              {lead.pitch_angle === "upgrade_site" ? (
                                <Badge variant="amber" className="text-[11px]">Upgrade Site</Badge>
                              ) : lead.pitch_angle === "new_site" ? (
                                <Badge variant="emerald" className="text-[11px]">New Site</Badge>
                              ) : null}
                              {lead.last_active_days != null && (
                                <Badge variant="secondary" className="font-mono text-[10px]">
                                  {lead.last_active_days}d ago
                                </Badge>
                              )}
                            </div>

                            <div className="grid gap-1 text-xs text-muted-foreground pt-0.5">
                              <div className="flex items-center gap-1.5 truncate font-mono">
                                {lead.email ? (
                                  <>
                                    <Mail className="size-3 shrink-0 text-primary/80" />
                                    <span className="truncate">{lead.email}</span>
                                  </>
                                ) : lead.whatsapp ? (
                                  <>
                                    <MessageCircle className="size-3 shrink-0 text-emerald-500" />
                                    <span className="truncate">{lead.whatsapp}</span>
                                  </>
                                ) : lead.website_url ? (
                                  <>
                                    <Globe className="size-3 shrink-0 text-muted-foreground" />
                                    <span className="truncate">{lead.website_url}</span>
                                  </>
                                ) : (
                                  <span className="text-muted-foreground/70">No direct email/WA</span>
                                )}
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="truncate">
                                  {lead.ig_handle ? `@${lead.ig_handle}` : lead.city || "YouTube"}
                                </span>
                                <span className="font-mono shrink-0">{lead.yt_subs.toLocaleString()} subs</span>
                              </div>
                            </div>
                          </div>

                          {lead.fired_signals && lead.fired_signals.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-1 border-t border-border/50">
                              {lead.fired_signals.slice(0, 2).map((s) => (
                                <Badge key={s} variant="outline" className="text-[10px] font-normal">
                                  {s}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </Card>
                      </Link>
                    ))}
                  </div>

                  {/* Pagination Bar */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-2.5 text-xs">
                      <span className="text-muted-foreground">
                        Page <span className="font-mono font-semibold text-foreground">{safePage}</span> of{" "}
                        <span className="font-mono font-semibold text-foreground">{totalPages}</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={safePage <= 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                        >
                          <ChevronLeft className="size-3.5" />
                          Previous
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={safePage >= totalPages}
                          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        >
                          Next
                          <ChevronRight className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* 3. PREVIOUS SEARCHES */}
          {nav === "history" && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Previous Searches ({runs.length})</CardTitle>
                <CardDescription>
                  Click any previous search to open its discovered results, or load its configuration to re-run.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {runs.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground space-y-3">
                    <p className="font-semibold text-foreground">No previous searches yet</p>
                    <Button type="button" size="sm" onClick={() => setNav("scraper")}>
                      Run Your First Search
                    </Button>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Search &amp; Location</TableHead>
                        <TableHead>Mode</TableHead>
                        <TableHead>Results</TableHead>
                        <TableHead>Quota</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {runs.map((run) => (
                        <TableRow
                          key={run.id}
                          className={run.mode === "live" ? "cursor-pointer hover:bg-accent/40" : ""}
                          onClick={() => {
                            if (run.mode === "live") {
                              setRunFilter(run.id);
                              setPage(1);
                              setNav("leads");
                            }
                          }}
                        >
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {run.created_at.slice(0, 16).replace("T", " ")}
                          </TableCell>
                          <TableCell>
                            <div className="font-semibold">{run.display_name}</div>
                            <div className="text-xs text-muted-foreground">{run.city}</div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={run.mode === "live" ? "emerald" : "outline"}>
                              {run.mode === "live" ? "Live" : "Dry-Run"}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono">{run.leads_found}</TableCell>
                          <TableCell className="font-mono">{run.quota_used}u</TableCell>
                          <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex gap-2">
                              {run.mode === "live" && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setRunFilter(run.id);
                                    setPage(1);
                                    setNav("leads");
                                  }}
                                >
                                  View Results
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setProfile({
                                    ...profile,
                                    niche_id: run.niche_id,
                                    display_name: run.display_name,
                                    location: { ...profile.location, city: run.city },
                                    keywords: run.keywords.length ? run.keywords : profile.keywords,
                                  });
                                  setNav("scraper");
                                }}
                              >
                                Re-run
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          )}

          {/* 3B. TEAM & USERS */}
          {nav === "users" && <TeamManagement isDemo={isDemo} />}

          {/* 4. PROFILE */}
          {nav === "profile" && (
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Operator Profile</CardTitle>
                  <CardDescription>Manage your workspace identity and hosted authentication.</CardDescription>
                </CardHeader>
                <Separator />
                <CardContent className="grid gap-4">
                  <div className="flex items-center gap-4">
                    <div className="flex size-12 items-center justify-center rounded-full bg-primary/15 text-primary">
                      <User className="size-6" />
                    </div>
                    <div>
                      <div className="font-semibold">{isDemo ? "Demo Viewer" : "Workspace Admin"}</div>
                      <div className="text-xs text-muted-foreground">
                        {isDemo
                          ? "Read-Only Access · Contact PII Masked"
                          : "Full Access · JWKS JWT + Refresh Token Auth"}
                      </div>
                    </div>
                  </div>
                  <div className="rounded-xl border border-border bg-muted/50 p-4 text-xs text-muted-foreground space-y-2">
                    <div className="flex items-center gap-2 font-medium text-foreground">
                      <ShieldCheck className="size-4 text-emerald-500" />
                      Hosted Auth Readiness (Supabase Auth)
                    </div>
                    <p>
                      When deployed to Cloudflare Pages / Vercel, <code>middleware.ts</code> locks <code>/</code> and{" "}
                      <code>/api/scrape</code> behind Google OAuth / Magic Link using your <code>ADMIN_EMAILS</code>{" "}
                      allowlist.
                    </p>
                  </div>
                  <Button asChild>
                    <Link href="/login">
                      <Lock className="size-4" />
                      Open Login Screen (/login)
                    </Link>
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Active Workspace Summary</CardTitle>
                  <CardDescription>Current engine and view-layer configuration.</CardDescription>
                </CardHeader>
                <Separator />
                <CardContent className="grid gap-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Engine Repo</span>
                    <code className="font-mono text-xs">lead-forge-engine/</code>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Web Repo</span>
                    <code className="font-mono text-xs">lead-forge-web/</code>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Compliance Mode</span>
                    <Badge variant="outline">{profile.compliance?.mode ?? "personal_research"}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Data Retention</span>
                    <span className="font-mono">{profile.compliance?.data_retention_days ?? 90} days</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* 5. SETTINGS */}
          {nav === "settings" && (
            <div className="grid gap-6 lg:grid-cols-12 items-start">
              <Card className="lg:col-span-8">
                <CardHeader>
                  <CardTitle className="text-base">API Keys (Session / .env)</CardTitle>
                  <CardDescription>
                    Loaded automatically from <code>.env</code> when present. Never stored in plaintext DB.
                  </CardDescription>
                </CardHeader>
                <Separator />
                <CardContent className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-1.5">
                    <div className="flex items-center justify-between">
                      <Label>YOUTUBE_API_KEY (10,000 units/day free)</Label>
                      <Badge variant={envStatus.youtube || youtubeApiKey ? "emerald" : "outline"} className="text-[10px]">
                        {envStatus.youtube ? "Configured in .env" : youtubeApiKey ? "Session Override" : "Missing"}
                      </Badge>
                    </div>
                    <Input
                      type="password"
                      placeholder={envStatus.youtube ? "Loaded from .env (optional override)" : "AIza..."}
                      value={youtubeApiKey}
                      onChange={(e) => setYoutubeApiKey(e.target.value)}
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <div className="flex items-center justify-between">
                      <Label>SERPAPI_API_KEY (250 searches/mo free)</Label>
                      <Badge variant={envStatus.serpapi || serpApiKey ? "emerald" : "outline"} className="text-[10px]">
                        {envStatus.serpapi ? "Configured in .env" : serpApiKey ? "Session Override" : "Missing"}
                      </Badge>
                    </div>
                    <Input
                      type="password"
                      placeholder={envStatus.serpapi ? "Loaded from .env" : "SerpApi key..."}
                      value={serpApiKey}
                      onChange={(e) => setSerpApiKey(e.target.value)}
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <div className="flex items-center justify-between">
                      <Label>APIFY_API_TOKEN (\$5/mo free credit)</Label>
                      <Badge variant={envStatus.apify || apifyToken ? "emerald" : "outline"} className="text-[10px]">
                        {envStatus.apify ? "Configured in .env" : apifyToken ? "Session Override" : "Missing"}
                      </Badge>
                    </div>
                    <Input
                      type="password"
                      placeholder={envStatus.apify ? "Loaded from .env" : "apify_api_..."}
                      value={apifyToken}
                      onChange={(e) => setApifyToken(e.target.value)}
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <div className="flex items-center justify-between">
                      <Label>GEMINI_API_KEY (Free tier in Google AI Studio)</Label>
                      <Badge variant={envStatus.gemini || geminiKey ? "emerald" : "outline"} className="text-[10px]">
                        {envStatus.gemini ? "Configured in .env" : geminiKey ? "Session Override" : "Missing"}
                      </Badge>
                    </div>
                    <Input
                      type="password"
                      placeholder={envStatus.gemini ? "Loaded from .env" : "AIza..."}
                      value={geminiKey}
                      onChange={(e) => setGeminiKey(e.target.value)}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card className="lg:col-span-4">
                <CardHeader>
                  <CardTitle className="text-base">Appearance &amp; Compliance</CardTitle>
                  <CardDescription>UI theme mode and data retention policy.</CardDescription>
                </CardHeader>
                <Separator />
                <CardContent className="grid gap-5">
                  <div className="rounded-xl border border-border bg-muted/30 p-4 text-xs text-muted-foreground">
                    Theme mode (Light / Dark) is controlled globally from the Top Navbar toggle and persisted across all
                    workspace pages.
                  </div>

                  <div className="grid gap-2">
                    <Label>Compliance Mode</Label>
                    <Select
                      value={profile.compliance?.mode ?? "personal_research"}
                      onValueChange={(mode) =>
                        setProfile({
                          ...profile,
                          compliance: { ...profile.compliance, mode },
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="personal_research">Personal Research (90-day retention)</SelectItem>
                        <SelectItem value="commercial_product">Commercial Product (Requires lawful basis)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
    </AppShell>
  );
}
