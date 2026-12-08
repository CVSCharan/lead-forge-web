"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AtSign,
  Code2,
  Database,
  Flame,
  Gauge,
  Hash,
  KeyRound,
  Loader2,
  Lock,
  MapPin,
  Moon,
  Play,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Terminal,
  User,
  Video,
  X,
} from "lucide-react";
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
import type { BrandKit } from "@/lib/brandkits";
import type { EnvStatus } from "@/lib/env";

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
  initialLeads: Record<string, string>[];
  sampleKits?: BrandKit[];
  envStatus: EnvStatus;
}

type NavSection = "scraper" | "leads" | "profile" | "settings";

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "custom-niche"
  );
}

export function ScraperConsole({ initialProfiles, initialLeads, envStatus }: ScraperConsoleProps) {
  const defaultProfile =
    initialProfiles.find((p) => p.niche_id === "music-bands-hyderabad") ?? initialProfiles[0];

  const [nav, setNav] = useState<NavSection>("scraper");
  const [isDark, setIsDark] = useState(true);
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

  const [keywordInput, setKeywordInput] = useState("");
  const [hashtagInput, setHashtagInput] = useState("");
  const [youtubeApiKey, setYoutubeApiKey] = useState("");
  const [serpApiKey, setSerpApiKey] = useState("");
  const [apifyToken, setApifyToken] = useState("");
  const [geminiKey, setGeminiKey] = useState("");
  const [leads, setLeads] = useState<Record<string, string>[]>(initialLeads);
  const [searchFilter, setSearchFilter] = useState("");
  const [minScoreFilter, setMinScoreFilter] = useState("");
  const [selectedLead, setSelectedLead] = useState<Record<string, string> | null>(null);
  const [leadStatusMap, setLeadStatusMap] = useState<Record<string, string>>({});
  const [leadNotesMap, setLeadNotesMap] = useState<Record<string, string>>({});
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState("");
  const [runError, setRunError] = useState("");

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add("dark");
    else root.classList.remove("dark");
  }, [isDark]);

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
    setLogs(dryRun ? "Running quota dry-run..." : "Executing YouTube discovery engine...");

    try {
      const res = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile, dryRun, youtubeApiKey }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        stdout?: string;
        stderr?: string;
        leads?: Record<string, string>[];
        error?: string;
      };

      const combined = [data.stderr, data.stdout].filter(Boolean).join("\n").trim();
      setLogs(combined || (data.ok ? "Completed." : ""));

      if (!res.ok || !data.ok) {
        setRunError(data.error || "Scrape failed.");
        return;
      }

      if (!dryRun && data.leads) {
        setLeads(data.leads);
      }
    } catch (err) {
      setRunError(err instanceof Error ? err.message : "Network error.");
    } finally {
      setRunning(false);
    }
  }

  const filteredLeads = useMemo(() => {
    const minScore = Number(minScoreFilter || 0);
    return leads.filter((l) => {
      const score = Number(l.qualification_score || 0);
      if (score < minScore) return false;
      if (!searchFilter.trim()) return true;
      const q = searchFilter.toLowerCase();
      return (
        (l.band_name || "").toLowerCase().includes(q) ||
        (l.ig_handle || "").toLowerCase().includes(q) ||
        (l.email || "").toLowerCase().includes(q)
      );
    });
  }, [leads, minScoreFilter, searchFilter]);

  const reachableCount = useMemo(
    () => leads.filter((l) => l.email || l.whatsapp || l.ig_handle).length,
    [leads]
  );

  const navItems: { id: NavSection; label: string; icon: typeof SlidersHorizontal; badge?: string }[] = [
    { id: "scraper", label: "Scraper", icon: SlidersHorizontal },
    { id: "leads", label: "Leads", icon: Database, badge: String(leads.length) },
    { id: "profile", label: "Profile", icon: User },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      {/* Fixed 4-Item Left Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-border bg-card/70 p-4 md:flex overflow-y-auto">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <Flame className="size-4" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
                Lead Forge
              </div>
              <div className="text-[11px] text-muted-foreground">Lead Engine</div>
            </div>
          </div>

          <nav className="grid gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = nav === item.id;
              return (
                <Button
                  key={item.id}
                  type="button"
                  variant={active ? "secondary" : "ghost"}
                  className="justify-between font-medium"
                  onClick={() => setNav(item.id)}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`size-4 ${active ? "text-primary" : "text-muted-foreground"}`} />
                    {item.label}
                  </span>
                  {item.badge && (
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {item.badge}
                    </Badge>
                  )}
                </Button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2.5 border-t border-border pt-4">
          <div className="flex items-center justify-between px-2 text-xs text-muted-foreground">
            <span>Theme</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 gap-1.5 px-2.5"
              onClick={() => setIsDark(!isDark)}
              aria-label="Toggle Light/Dark theme"
            >
              {isDark ? <Sun className="size-3.5 text-amber-400" /> : <Moon className="size-3.5" />}
              {isDark ? "Light" : "Dark"}
            </Button>
          </div>
          <Button variant="outline" size="sm" className="w-full justify-start" asChild>
            <Link href="/login">
              <Lock className="size-3.5 text-primary" />
              Sign In (/login)
            </Link>
          </Button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Pinned Header */}
        <header className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-background/90 px-6 py-3 backdrop-blur-xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-base font-semibold" style={{ fontFamily: "var(--font-display)" }}>
              {nav === "scraper"
                ? "New Discovery Scrape"
                : nav === "leads"
                  ? "Leads & Conversion"
                  : nav === "profile"
                    ? "Account & Workspace"
                    : "Settings & API Keys"}
            </h1>
            <Badge variant="amber" className="hidden sm:inline-flex">
              {profile.display_name} · {profile.location.city}
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <div className="md:hidden w-36">
              <Select value={nav} onValueChange={(v) => setNav(v as NavSection)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {navItems.map((i) => (
                    <SelectItem key={i.id} value={i.id}>
                      {i.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button
              type="button"
              variant="outline"
              size="icon"
              className="md:hidden"
              onClick={() => setIsDark(!isDark)}
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>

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
          </div>
        </header>

        {/* Scrollable Inner Canvas */}
        <main className="mx-auto w-full max-w-6xl flex-1 overflow-y-auto p-6 space-y-6">
          {/* 1. SINGLE-PAGE RUN BUILDER (No Nested Tabs) */}
          {nav === "scraper" && (
            <div className="grid gap-6 lg:grid-cols-12 items-start">
              {/* LEFT COLUMN: Target + Collapsible Platform Sources */}
              <div className="grid gap-5 lg:col-span-7">
                {/* Target & Location */}
                <Card>
                  <CardHeader className="flex-row flex-wrap items-start justify-between gap-4">
                    <div>
                      <CardTitle className="text-base">Who &amp; Where</CardTitle>
                      <CardDescription>Pick a template or enter any business type and city.</CardDescription>
                    </div>
                    <div className="w-full sm:w-56">
                      <Select value={selectedId} onValueChange={handlePresetChange}>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose template" />
                        </SelectTrigger>
                        <SelectContent>
                          {initialProfiles.map((p) => (
                            <SelectItem key={p.niche_id} value={p.niche_id}>
                              {p.display_name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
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

                {/* Progressive Disclosure Platform Cards */}
                <div className="grid gap-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-1">
                    Data Sources (Enable to configure)
                  </div>

                  {/* YouTube Card */}
                  <Card className="p-4 gap-4">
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
                          <div className="grid gap-3 sm:grid-cols-2 pt-1">
                            <div className="grid gap-1.5">
                              <Label>Max Searches (100u each)</Label>
                              <Input
                                type="number"
                                min={0}
                                max={100}
                                value={profile.caps.max_youtube_searches}
                                onChange={(e) =>
                                  setProfile({
                                    ...profile,
                                    caps: { ...profile.caps, max_youtube_searches: Number(e.target.value) },
                                  })
                                }
                              />
                            </div>
                            <div className="grid gap-1.5">
                              <Label>Subscriber Range</Label>
                              <div className="flex items-center gap-2">
                                <Input
                                  type="number"
                                  value={profile.qualification_rubric.reach_band.min}
                                  onChange={(e) =>
                                    setProfile({
                                      ...profile,
                                      qualification_rubric: {
                                        ...profile.qualification_rubric,
                                        reach_band: {
                                          ...profile.qualification_rubric.reach_band,
                                          min: Number(e.target.value),
                                        },
                                      },
                                    })
                                  }
                                />
                                <span className="text-xs text-muted-foreground">–</span>
                                <Input
                                  type="number"
                                  value={profile.qualification_rubric.reach_band.max}
                                  onChange={(e) =>
                                    setProfile({
                                      ...profile,
                                      qualification_rubric: {
                                        ...profile.qualification_rubric,
                                        reach_band: {
                                          ...profile.qualification_rubric.reach_band,
                                          max: Number(e.target.value),
                                        },
                                      },
                                    })
                                  }
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </Card>

                  {/* Google Search Card */}
                  <Card className="p-4 gap-3">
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

                  {/* Instagram Hashtags Card */}
                  <Card className="p-4 gap-4">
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

                  {/* Google Maps Card */}
                  <Card className="p-4">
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
                </div>
              </div>

              {/* RIGHT COLUMN: Pinned Run Summary, Scoring & Execution */}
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
                    <div className="grid grid-cols-5 gap-2">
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
                    <CardDescription>
                      Test quota usage for free, or run a live scrape into <code>leads.csv</code>.
                    </CardDescription>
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
                      <Button type="button" disabled={running} onClick={() => executeScrape(false)}>
                        {running ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
                        Start Live Scrape
                      </Button>
                    </div>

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

          {/* 2. LEADS & CONVERSION */}
          {nav === "leads" && (
            <>
              <Card>
                <CardHeader className="flex-row flex-wrap items-center justify-between gap-4">
                  <div>
                    <CardTitle className="text-base">
                      Leads ({filteredLeads.length} · {reachableCount} reachable)
                    </CardTitle>
                    <CardDescription>
                      Click any lead to open its Details &amp; Conversion view (Not Converted vs. Converted).
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Input
                      className="w-56"
                      placeholder="Filter name, @ig, email..."
                      value={searchFilter}
                      onChange={(e) => setSearchFilter(e.target.value)}
                    />
                    <Input
                      type="number"
                      className="w-28"
                      placeholder="Min score"
                      value={minScoreFilter}
                      onChange={(e) => setMinScoreFilter(e.target.value)}
                    />
                  </div>
                </CardHeader>
                <CardContent>
                  {filteredLeads.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground space-y-3">
                      <p className="font-semibold text-foreground">No leads scraped yet</p>
                      <p className="mx-auto max-w-md">
                        Run your first discovery search to populate reachable businesses, contacts, and qualification
                        scores here.
                      </p>
                      <Button type="button" size="sm" onClick={() => setNav("scraper")}>
                        Go to Scraper
                      </Button>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Score</TableHead>
                          <TableHead>Name</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Instagram</TableHead>
                          <TableHead>Email / WhatsApp</TableHead>
                          <TableHead>YT Subs</TableHead>
                          <TableHead>Details</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredLeads.map((lead, i) => {
                          const key = lead.youtube_channel_id || lead.band_name || String(i);
                          const status = leadStatusMap[key] ?? "not_converted";
                          return (
                            <TableRow key={key}>
                              <TableCell>
                                <Badge variant="amber" className="font-mono">
                                  {lead.qualification_score}
                                </Badge>
                              </TableCell>
                              <TableCell className="font-semibold">{lead.band_name}</TableCell>
                              <TableCell>
                                <Badge variant={status === "converted" ? "emerald" : "outline"}>
                                  {status === "converted"
                                    ? "Converted"
                                    : status === "contacted"
                                      ? "Contacted"
                                      : "Not Converted"}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-muted-foreground">
                                {lead.ig_handle ? `@${lead.ig_handle}` : "—"}
                              </TableCell>
                              <TableCell className="font-mono text-xs">{lead.email || lead.whatsapp || "—"}</TableCell>
                              <TableCell className="font-mono">{Number(lead.yt_subs || 0).toLocaleString()}</TableCell>
                              <TableCell>
                                <Button variant="outline" size="sm" onClick={() => setSelectedLead(lead)}>
                                  Open Details
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>

              <Dialog open={Boolean(selectedLead)} onOpenChange={(open) => !open && setSelectedLead(null)}>
                <DialogContent className="max-w-xl">
                  {selectedLead && (
                    <>
                      <DialogHeader>
                        <DialogTitle>{selectedLead.band_name}</DialogTitle>
                        <DialogDescription>
                          Lead Details &amp; Conversion Status (Score: {selectedLead.qualification_score}/100)
                        </DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 text-sm">
                        <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-muted/40 p-3.5">
                          <div>
                            <div className="text-xs text-muted-foreground">Instagram</div>
                            <div className="font-medium">
                              {selectedLead.ig_handle ? `@${selectedLead.ig_handle}` : "—"}
                            </div>
                          </div>
                          <div>
                            <div className="text-xs text-muted-foreground">Email / WhatsApp</div>
                            <div className="font-mono text-xs">{selectedLead.email || selectedLead.whatsapp || "—"}</div>
                          </div>
                        </div>

                        <div className="grid gap-2">
                          <Label>Conversion Status</Label>
                          <Select
                            value={
                              leadStatusMap[selectedLead.youtube_channel_id || selectedLead.band_name] ??
                              "not_converted"
                            }
                            onValueChange={(val) =>
                              setLeadStatusMap({
                                ...leadStatusMap,
                                [selectedLead.youtube_channel_id || selectedLead.band_name]: val,
                              })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="not_converted">Not Converted (Outreach Pending)</SelectItem>
                              <SelectItem value="contacted">Contacted / Follow-up</SelectItem>
                              <SelectItem value="converted">Converted (Active Client)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="grid gap-2">
                          <Label>Outreach / Client Notes (Testimonials, Venues, Requirements)</Label>
                          <Input
                            placeholder="Add notes, consultation feedback, or client requirements..."
                            value={leadNotesMap[selectedLead.youtube_channel_id || selectedLead.band_name] ?? ""}
                            onChange={(e) =>
                              setLeadNotesMap({
                                ...leadNotesMap,
                                [selectedLead.youtube_channel_id || selectedLead.band_name]: e.target.value,
                              })
                            }
                          />
                        </div>
                      </div>
                    </>
                  )}
                </DialogContent>
              </Dialog>
            </>
          )}

          {/* 3. PROFILE */}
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
                      <div className="font-semibold">Workspace Owner</div>
                      <div className="text-xs text-muted-foreground">Local Development Mode (Unauthenticated)</div>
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

          {/* 4. SETTINGS */}
          {nav === "settings" && (
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">API Keys (Session / Env)</CardTitle>
                  <CardDescription>
                    Configure free-tier keys for YouTube, SerpApi, Apify, and Gemini. Stored in session memory only.
                  </CardDescription>
                </CardHeader>
                <Separator />
                <CardContent className="grid gap-4">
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

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Appearance &amp; Compliance</CardTitle>
                  <CardDescription>UI theme mode and data retention policy.</CardDescription>
                </CardHeader>
                <Separator />
                <CardContent className="grid gap-5">
                  <div className="flex items-center justify-between rounded-xl border border-border p-4">
                    <div>
                      <div className="text-sm font-medium">Dark Mode</div>
                      <div className="text-xs text-muted-foreground">Switch between Light and Dark console themes.</div>
                    </div>
                    <Switch checked={isDark} onCheckedChange={setIsDark} />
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
        </main>
      </div>
    </div>
  );
}
