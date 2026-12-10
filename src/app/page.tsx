import { type NicheProfile, ScraperConsole } from "@/components/ScraperConsole";
import { getCurrentRole, getCurrentSessionEmail, maskLeadForDemo } from "@/lib/auth";
import { listAllBrandKits } from "@/lib/brandkits";
import { getEnvStatus } from "@/lib/env";
import { getAllLeads, getAllRuns, type ScrapeRun } from "@/lib/storage";

export const dynamic = "force-dynamic";

function runsToProfiles(runs: ScrapeRun[]): NicheProfile[] {
  const seen = new Set<string>();
  const profiles: NicheProfile[] = [];

  for (const r of runs) {
    if (!r.niche_id || seen.has(r.niche_id)) continue;
    seen.add(r.niche_id);
    profiles.push({
      version: "1.0.0",
      niche_id: r.niche_id,
      display_name: r.display_name || r.niche_id,
      location: { city: r.city || "", region: "", country: "India" },
      keywords: Array.isArray(r.keywords) ? r.keywords : [],
      hashtags: [],
      platforms: {
        youtube: Boolean(r.platforms?.youtube ?? true),
        google_search: Boolean(r.platforms?.google_search),
        ig_hashtag: Boolean(r.platforms?.ig_hashtag),
        google_maps: Boolean(r.platforms?.google_maps),
      },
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
      budget_signal_rules: [],
      theme_presets: ["dark_stage", "minimal_editorial", "vibrant_studio"],
      compliance: { mode: "personal_research", data_retention_days: 90 },
    });
  }
  return profiles;
}

export default async function HomePage() {
  const [leads, runs, sampleKits, envStatus, role, sessionEmail] = await Promise.all([
    getAllLeads(),
    getAllRuns(),
    listAllBrandKits(),
    getEnvStatus(),
    getCurrentRole(),
    getCurrentSessionEmail(),
  ]);

  const profiles = runsToProfiles(runs);
  const visibleLeads = role === "demo" ? leads.map(maskLeadForDemo) : leads;

  return (
    <ScraperConsole
      initialProfiles={profiles}
      initialLeads={visibleLeads}
      initialRuns={runs}
      sampleKits={sampleKits}
      envStatus={envStatus}
      role={role}
      sessionEmail={sessionEmail}
    />
  );
}
