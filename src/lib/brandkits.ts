export type VibeTheme = "dark_stage" | "minimal_editorial" | "vibrant_studio";

export interface Testimonial {
  quote: string;
  author: string;
  event?: string;
}

export interface BrandKit {
  lead_slug: string;
  brand_name: string;
  tagline: string;
  vibe_theme: VibeTheme;
  accent_override: string | null;
  about_copy: string;
  offerings: string[];
  featured_youtube_ids: string[];
  spotify_url: string | null;
  booking_email: string | null;
  whatsapp_url: string | null;
  location?: string;
  past_venues?: string[];
  testimonials?: Testimonial[];
  is_sample?: boolean;
}

export const THEME_DEFAULTS: Record<VibeTheme, { label: string; accent: string; description: string }> = {
  dark_stage: {
    label: "Dark Stage",
    accent: "#F59E0B",
    description: "Obsidian stage lighting, bold display typography, and warm amber highlights.",
  },
  minimal_editorial: {
    label: "Minimal Editorial",
    accent: "#B45309",
    description: "Warm ivory editorial layout with serif headlines and clean gallery framing.",
  },
  vibrant_studio: {
    label: "Vibrant Studio",
    accent: "#EC4899",
    description: "Electric studio indigo backdrop with high-contrast gradients and energetic cards.",
  },
};

export const SAMPLE_BRAND_KITS: BrandKit[] = [
  {
    lead_slug: "deccan-echo-hyd",
    brand_name: "Deccan Echo",
    tagline: "Indie Rock & Live Acoustic Sessions from Hyderabad",
    vibe_theme: "dark_stage",
    accent_override: "#F59E0B",
    about_copy:
      "Born in Jubilee Hills and raised on Hyderabad's live-music circuit, Deccan Echo blends atmospheric indie rock with soulful Telugu and Hindi acoustic arrangements. From intimate rooftop sessions to 1,500-capacity festival stages, every set is built for live energy.",
    offerings: ["Live Concerts", "Corporate Events", "Wedding Receptions", "Acoustic Sessions"],
    featured_youtube_ids: ["5qap5aO4i9A", "DWcJFNfaw9c"],
    spotify_url: "https://open.spotify.com",
    booking_email: "bookings@deccanecho.example.com",
    whatsapp_url: "https://wa.me/919800000001",
    location: "Hyderabad, Telangana",
    past_venues: ["Hard Rock Cafe Hyderabad", "Heart Cup Coffee", "Moonshine Project", "Novotel HICC"],
    testimonials: [
      {
        quote: "Deccan Echo had the entire crowd singing along from the first acoustic track to the final encore.",
        author: "Rohan Mehta",
        event: "Corporate Annual Gala, HITEC City",
      },
      {
        quote: "Super professional soundcheck and seamless coordination for our sangeet night.",
        author: "Ananya & Karthik",
        event: "Wedding Reception, Jubilee Hills",
      },
    ],
    is_sample: true,
  },
  {
    lead_slug: "monsoon-strings-hyd",
    brand_name: "Monsoon Strings",
    tagline: "Contemporary Fusion & Unplugged Ensembles",
    vibe_theme: "minimal_editorial",
    accent_override: "#0F766E",
    about_copy:
      "A four-piece acoustic and classical-fusion collective crafting bespoke soundscapes for destination weddings, gallery openings, and private cultural evenings across Hyderabad and Bengaluru.",
    offerings: ["Wedding Sangeet & Cocktail", "Private Soirées", "Cultural Festivals", "Studio Sessions"],
    featured_youtube_ids: ["5qap5aO4i9A", "DWcJFNfaw9c"],
    spotify_url: "https://open.spotify.com",
    booking_email: "hello@monsoonstrings.example.com",
    whatsapp_url: "https://wa.me/919800000002",
    location: "Hyderabad, Telangana",
    past_venues: ["Taj Falaknuma Palace", "Chowmahalla Palace", "ITC Kohenur"],
    is_sample: true,
  },
  {
    lead_slug: "charminar-groove-hyd",
    brand_name: "Charminar Groove Co.",
    tagline: "High-Energy Funk, Bollywood & Retro Live Band",
    vibe_theme: "vibrant_studio",
    accent_override: "#EC4899",
    about_copy:
      "Six-piece brass, synth, and percussion powerhouse turning corporate offsites, college fests, and sangeet nights into full-floor dance parties. Full sound & backline coordination included.",
    offerings: ["Corporate Galas", "College Fests", "Sangeet & After-Parties", "Club Residencies"],
    featured_youtube_ids: ["DWcJFNfaw9c", "5qap5aO4i9A"],
    spotify_url: "https://open.spotify.com",
    booking_email: "gigs@charminargroove.example.com",
    whatsapp_url: "https://wa.me/919800000003",
    location: "Hyderabad, Telangana",
    past_venues: ["Tabula Rasa", "Prism Club", "ISB Hyderabad Fest"],
    is_sample: true,
  },
];

async function fetchFromSupabase(slug: string): Promise<BrandKit | null> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  try {
    const res = await fetch(
      `${url}/rest/v1/brand_kits?lead_slug=eq.${encodeURIComponent(slug)}&select=*`,
      {
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
        },
        next: { revalidate: 60 },
      }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as BrandKit[];
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

export async function getBrandKitBySlug(slug: string): Promise<BrandKit | null> {
  const remote = await fetchFromSupabase(slug);
  if (remote) return remote;
  return SAMPLE_BRAND_KITS.find((b) => b.lead_slug === slug) ?? null;
}

export async function listAllBrandKits(): Promise<BrandKit[]> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (url && key) {
    try {
      const res = await fetch(`${url}/rest/v1/brand_kits?select=*&order=created_at.desc&limit=24`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        next: { revalidate: 60 },
      });
      if (res.ok) {
        const rows = (await res.json()) as BrandKit[];
        if (rows.length > 0) return rows;
      }
    } catch {
      // fall through to samples
    }
  }
  return SAMPLE_BRAND_KITS;
}
