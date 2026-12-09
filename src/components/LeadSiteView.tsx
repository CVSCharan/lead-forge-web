import Link from "next/link";
import type { CSSProperties } from "react";
import {
  ArrowUpRight,
  Calendar,
  ExternalLink,
  Home,
  Mail,
  MapPin,
  MessageCircle,
  Music,
  Quote,
  Sparkles,
  Users,
} from "lucide-react";
import { BookingForm } from "@/components/BookingForm";
import { ClaimSiteButton } from "@/components/ClaimSiteButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { type BrandKit, THEME_DEFAULTS } from "@/lib/brandkits";

interface LeadSiteViewProps {
  kit: BrandKit;
  mode: "preview" | "client";
}

export function LeadSiteView({ kit, mode }: LeadSiteViewProps) {
  const preset = THEME_DEFAULTS[kit.vibe_theme];
  const accent = kit.accent_override || preset.accent;
  const isEditorial = kit.vibe_theme === "minimal_editorial";
  const isDarkStage = kit.vibe_theme === "dark_stage";
  const isVibrant = kit.vibe_theme === "vibrant_studio";

  const heroVideo = kit.featured_youtube_ids[0];
  const remainingVideos = isDarkStage ? kit.featured_youtube_ids.slice(1) : kit.featured_youtube_ids;

  return (
    <div
      className={`theme-${kit.vibe_theme} min-h-screen bg-background text-foreground`}
      style={{ "--primary": accent } as CSSProperties}
    >
      {mode === "preview" && (
        <div className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link href="/">
                  <Home className="size-3.5" />
                  Home
                </Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/?tab=leads">
                  <Users className="size-3.5" />
                  Leads
                </Link>
              </Button>
              <Badge variant="amber">Unclaimed Preview · {preset.label}</Badge>
              <Button variant="ghost" size="sm" asChild>
                <Link href={`/client/${kit.lead_slug}`}>
                  Live Client Mode
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </Button>
            </div>
            <ClaimSiteButton leadSlug={kit.lead_slug} brandName={kit.brand_name} bookingEmail={kit.booking_email} />
          </div>
        </div>
      )}

      {/* HERO — Distinct per theme */}
      {isDarkStage && (
        <header className="relative overflow-hidden border-b border-border py-16 md:py-24">
          <div
            className="pointer-events-none absolute -top-32 left-1/3 h-96 w-[700px] -translate-x-1/2 rounded-full blur-3xl opacity-25"
            style={{ background: accent }}
          />
          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <Badge variant="amber" className="mb-4">
                <MapPin className="size-3" />
                {kit.location ?? "Live Performances"}
              </Badge>
              <h1
                className="text-4xl font-bold uppercase tracking-tight sm:text-6xl"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {kit.brand_name}
              </h1>
              <p className="mt-4 text-lg text-muted-foreground">{kit.tagline}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button size="lg" asChild>
                  <a href="#book">
                    <Calendar className="size-4" />
                    Book Live Set
                  </a>
                </Button>
                {kit.whatsapp_url && (
                  <Button variant="outline" size="lg" asChild>
                    <a href={kit.whatsapp_url} target="_blank" rel="noopener noreferrer">
                      <MessageCircle className="size-4" />
                      WhatsApp
                    </a>
                  </Button>
                )}
              </div>
            </div>
            {heroVideo && (
              <div className="lg:col-span-6">
                <Card className="overflow-hidden border-white/15 bg-black/60 p-1.5 shadow-2xl">
                  <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
                    <iframe
                      className="absolute inset-0 h-full w-full border-0"
                      src={`https://www.youtube.com/embed/${heroVideo}`}
                      title={`${kit.brand_name} featured live session`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                </Card>
              </div>
            )}
          </div>
        </header>
      )}

      {isEditorial && (
        <header className="border-b border-border py-20 md:py-28">
          <div className="mx-auto max-w-4xl px-6 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
              {kit.location ?? "Live Ensemble"} · Official Portfolio
            </p>
            <h1
              className="mt-5 text-5xl font-normal tracking-tight sm:text-7xl md:text-8xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {kit.brand_name}
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground">{kit.tagline}</p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <Button size="lg" className="rounded-none px-8" asChild>
                <a href="#book">Request Availability</a>
              </Button>
              {kit.spotify_url && (
                <Button variant="outline" size="lg" className="rounded-none px-8" asChild>
                  <a href={kit.spotify_url} target="_blank" rel="noopener noreferrer">
                    Listen on Spotify
                  </a>
                </Button>
              )}
            </div>
          </div>
        </header>
      )}

      {isVibrant && (
        <header className="relative overflow-hidden border-b border-border py-20 md:py-28">
          <div
            className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full blur-3xl opacity-30"
            style={{ background: accent }}
          />
          <div className="pointer-events-none absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-indigo-500/30 blur-3xl" />
          <div className="relative mx-auto max-w-6xl px-6">
            <Badge className="mb-5 bg-white/10 text-white backdrop-blur-md">
              <Sparkles className="size-3" />
              {kit.location ?? "High-Energy Live Act"}
            </Badge>
            <h1
              className="max-w-4xl text-5xl font-extrabold tracking-tight sm:text-7xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {kit.brand_name}
            </h1>
            <p className="mt-4 max-w-2xl text-xl text-slate-200">{kit.tagline}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" className="rounded-full px-7 shadow-lg" asChild>
                <a href="#book">
                  <Calendar className="size-4" />
                  Book Now
                </a>
              </Button>
              {kit.whatsapp_url && (
                <Button variant="outline" size="lg" className="rounded-full px-7" asChild>
                  <a href={kit.whatsapp_url} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="size-4" />
                    WhatsApp Direct
                  </a>
                </Button>
              )}
              {kit.spotify_url && (
                <Button variant="outline" size="lg" className="rounded-full px-7" asChild>
                  <a href={kit.spotify_url} target="_blank" rel="noopener noreferrer">
                    <Music className="size-4" />
                    Spotify
                    <ExternalLink className="size-3.5 opacity-60" />
                  </a>
                </Button>
              )}
            </div>
          </div>
        </header>
      )}

      {/* Featured Videos */}
      {remainingVideos.length > 0 && (
        <section className="border-b border-border py-16">
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl" style={{ fontFamily: "var(--font-display)" }}>
              {isDarkStage ? "More Live Sessions" : "Featured Live Sessions"}
            </h2>
            <p className="mt-2 mb-8 text-muted-foreground">Auto-synced from {kit.brand_name}&apos;s YouTube channel.</p>

            <div className="grid gap-6 md:grid-cols-2">
              {remainingVideos.map((vid, idx) => (
                <Card
                  key={vid}
                  className={`overflow-hidden p-0 ${isEditorial ? "rounded-none" : isVibrant ? "rounded-3xl" : ""}`}
                >
                  <div className="relative aspect-video w-full bg-black">
                    <iframe
                      className="absolute inset-0 h-full w-full border-0"
                      src={`https://www.youtube.com/embed/${vid}`}
                      title={`${kit.brand_name} performance ${idx + 1}`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* About, Venues & Offerings */}
      <section className="border-b border-border py-16">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl" style={{ fontFamily: "var(--font-display)" }}>
            About &amp; Packages
          </h2>
          <p className="mt-2 max-w-3xl text-muted-foreground">{kit.about_copy}</p>

          {kit.past_venues && kit.past_venues.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <Badge variant="amber">Played At</Badge>
              {kit.past_venues.map((venue) => (
                <Badge key={venue} variant="outline" className={isEditorial ? "rounded-none" : ""}>
                  {venue}
                </Badge>
              ))}
            </div>
          )}

          {isEditorial ? (
            <div className="mt-8 divide-y divide-border border-y border-border">
              {kit.offerings.map((offering, i) => (
                <div key={offering} className="flex flex-wrap items-center justify-between gap-4 py-5">
                  <div className="flex items-baseline gap-6">
                    <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
                    <h3 className="text-2xl font-normal" style={{ fontFamily: "var(--font-display)" }}>
                      {offering}
                    </h3>
                  </div>
                  <a href="#book" className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-primary hover:underline">
                    Inquire
                    <ArrowUpRight className="size-3.5" />
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {kit.offerings.map((offering, i) => (
                <Card key={offering} className={`justify-between ${isVibrant ? "rounded-3xl border-white/15" : ""}`}>
                  <div>
                    <span className="text-xs font-bold tracking-widest text-primary">0{i + 1}</span>
                    <h3 className="mt-2 text-lg font-semibold" style={{ fontFamily: "var(--font-display)" }}>
                      {offering}
                    </h3>
                  </div>
                  <a href="#book" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                    Inquire about {offering}
                    <ArrowUpRight className="size-3.5" />
                  </a>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Testimonials */}
      {kit.testimonials && kit.testimonials.length > 0 && (
        <section className="border-b border-border py-16">
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl" style={{ fontFamily: "var(--font-display)" }}>
              Client &amp; Venue Testimonials
            </h2>
            <p className="mt-2 mb-8 text-muted-foreground">Verified feedback from past performances and events.</p>
            <div className="grid gap-6 md:grid-cols-2">
              {kit.testimonials.map((t, idx) => (
                <Card key={idx} className={`justify-between gap-4 ${isEditorial ? "rounded-none" : isVibrant ? "rounded-3xl" : ""}`}>
                  <div className="flex gap-3">
                    <Quote className="size-5 shrink-0 text-primary opacity-70" />
                    <p className="text-sm leading-relaxed sm:text-base">{t.quote}</p>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    <strong className="text-foreground">{t.author}</strong>
                    {t.event ? ` · ${t.event}` : ""}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Booking Form */}
      <section id="book" className="py-16">
        <div className="mx-auto grid max-w-6xl items-start gap-10 px-6 md:grid-cols-2">
          <div>
            <Badge variant="amber" className="mb-3">
              Direct Inquiry
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl" style={{ fontFamily: "var(--font-display)" }}>
              Book {kit.brand_name}
            </h2>
            <p className="mt-2 text-muted-foreground">
              Looking for live music for a wedding, corporate offsite, or venue night? Send your event details and get a
              fast response.
            </p>

            <Separator className="my-6" />

            <div className="grid gap-3 text-sm text-muted-foreground">
              {kit.booking_email && (
                <div className="flex items-center gap-2">
                  <Mail className="size-4 text-primary" />
                  <span>{kit.booking_email}</span>
                </div>
              )}
              {kit.whatsapp_url && (
                <div className="flex items-center gap-2">
                  <MessageCircle className="size-4 text-primary" />
                  <a href={kit.whatsapp_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                    Message directly on WhatsApp
                  </a>
                </div>
              )}
            </div>
          </div>

          <BookingForm leadSlug={kit.lead_slug} brandName={kit.brand_name} offerings={kit.offerings} />
        </div>
      </section>

      <footer className="border-t border-border py-8 text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6">
          <span>© {new Date().getFullYear()} {kit.brand_name}</span>
          <span>{mode === "preview" ? "Live Demo Preview · Ready for custom domain" : "Official Artist Site"}</span>
        </div>
      </footer>
    </div>
  );
}
