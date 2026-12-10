import type { NicheProfile } from "@/components/ScraperConsole";

export const DEFAULT_PROFILES: NicheProfile[] = [
  {
    version: "1.0.0",
    niche_id: "music-bands-hyderabad",
    display_name: "Music Bands & Live Acts",
    location: { city: "Hyderabad", region: "Telangana", country: "India" },
    keywords: [
      "music band Hyderabad",
      "live band Hyderabad",
      "indie band Hyderabad",
      "Hyderabad live session",
      "wedding band Hyderabad",
    ],
    hashtags: ["hyderabadband", "hyderabadlivemusic", "indiemusichyderabad"],
    platforms: { youtube: true, google_search: true, ig_hashtag: false, google_maps: false },
    caps: {
      max_youtube_searches: 5,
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
      { signal: "wedding_corporate_page", points: 6, detect: "regex", pattern: "(wedding|corporate|sangeet|private event)" },
    ],
    theme_presets: ["dark_stage", "minimal_editorial", "vibrant_studio"],
    compliance: { mode: "personal_research", data_retention_days: 90 },
  },
  {
    version: "1.0.0",
    niche_id: "indie-cafes-bengaluru",
    display_name: "Indie Cafes & Roasteries",
    location: { city: "Bengaluru", region: "Karnataka", country: "India" },
    keywords: ["specialty coffee Bengaluru", "indie cafe Bangalore", "roastery Bengaluru"],
    hashtags: ["bangalorecoffee", "bengalurucafe"],
    platforms: { youtube: true, google_search: true, ig_hashtag: false, google_maps: true },
    caps: {
      max_youtube_searches: 5,
      max_posts_per_hashtag: 80,
      max_apify_profiles: 25,
      max_run_spend_usd: 1.5,
      dry_run: false,
    },
    qualification_rubric: {
      min_score_to_enrich: 55,
      weights: { reachability: 35, activity: 20, website_gap: 15, reach_band: 15, budget_signal: 15 },
      reach_band: { min: 500, max: 80000 },
      active_within_days: 60,
    },
    budget_signal_rules: [
      { signal: "catering_events", points: 6, detect: "regex", pattern: "(catering|events|wholesale|roastery)" },
    ],
    theme_presets: ["minimal_editorial", "vibrant_studio", "dark_stage"],
    compliance: { mode: "personal_research", data_retention_days: 90 },
  },
];
