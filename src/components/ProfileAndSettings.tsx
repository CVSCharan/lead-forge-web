"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AtSign,
  Bell,
  Bot,
  CheckCircle2,
  Globe,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Settings2,
  ShieldCheck,
  Sparkles,
  User,
  Video,
  Workflow,
} from "lucide-react";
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
import type { EnvStatus } from "@/lib/env";

interface ProfileViewProps {
  isDemo: boolean;
  sessionEmail: string | null;
  complianceMode: string;
  dataRetentionDays: number;
}

export function ProfileView({
  isDemo,
  sessionEmail,
  complianceMode,
  dataRetentionDays,
}: ProfileViewProps) {
  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState(sessionEmail || "");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMessage, setResetMessage] = useState("");
  const [resetError, setResetError] = useState("");

  async function handleResetSubmit(e: React.FormEvent) {
    e.preventDefault();
    setResetLoading(true);
    setResetMessage("");
    setResetError("");
    try {
      const res = await fetch("/api/auth/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail.trim() }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setResetError(data.error || "Could not send password reset email.");
        return;
      }
      setResetMessage(`Password recovery link sent to ${resetEmail.trim()}.`);
    } catch {
      setResetError("Network error while requesting password reset.");
    } finally {
      setResetLoading(false);
    }
  }

  const displayEmail = isDemo ? "demo@leadforge.local" : sessionEmail || "admin@lead-forge.in";

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Operator Identity</CardTitle>
          <CardDescription>Signed-in session details, role permissions, and password recovery.</CardDescription>
        </CardHeader>
        <Separator />
        <CardContent className="grid gap-4 pt-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                <User className="size-6" />
              </div>
              <div className="min-w-0">
                <div className="truncate font-semibold">{isDemo ? "Demo Viewer" : "Workspace Admin"}</div>
                <div className="flex items-center gap-1.5 truncate font-mono text-xs text-muted-foreground">
                  <Mail className="size-3 shrink-0" />
                  <span className="truncate">{displayEmail}</span>
                </div>
              </div>
            </div>
            <Badge variant={isDemo ? "secondary" : "emerald"} className="shrink-0">
              {isDemo ? "Demo" : "Admin"}
            </Badge>
          </div>

          <div className="rounded-xl border border-border bg-muted/40 p-4 text-xs text-muted-foreground space-y-2">
            <div className="flex items-center gap-2 font-medium text-foreground">
              <ShieldCheck className="size-4 text-emerald-500" />
              {isDemo ? "Read-Only Demo Sandbox" : "JWKS JWT + Refresh Token Session"}
            </div>
            <p>
              {isDemo
                ? "Contact PII (emails, WhatsApp numbers) is masked and live scraping, team edits, and audit logs are disabled."
                : "Full workspace permissions enabled: live scrapes, CRM status updates, team management, and audit logs."}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {!isDemo && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setResetEmail(displayEmail);
                  setResetMessage("");
                  setResetError("");
                  setResetOpen(true);
                }}
              >
                <KeyRound className="size-4" />
                Reset Password
              </Button>
            )}
            <Button asChild variant={isDemo ? "default" : "secondary"}>
              <Link href="/login">
                <Lock className="size-4" />
                {isDemo ? "Sign In as Admin" : "Switch Account"}
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Active Workspace &amp; Compliance</CardTitle>
          <CardDescription>Repository isolation and data retention policy.</CardDescription>
        </CardHeader>
        <Separator />
        <CardContent className="grid gap-3 pt-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Engine Repo</span>
            <code className="font-mono text-xs">lead-forge-engine/</code>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Web Repo</span>
            <code className="font-mono text-xs">lead-forge-web/</code>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Compliance Mode</span>
            <Badge variant="outline">{complianceMode}</Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Data Retention</span>
            <span className="font-mono">{dataRetentionDays} days</span>
          </div>
        </CardContent>
      </Card>

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reset Operator Password</DialogTitle>
            <DialogDescription>
              Send a Supabase password recovery link to your registered Admin email address.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleResetSubmit} className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="reset-email">Admin Email</Label>
              <Input
                id="reset-email"
                type="email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                required
              />
            </div>
            {resetError && (
              <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {resetError}
              </p>
            )}
            {resetMessage && (
              <p className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="size-4 shrink-0" />
                {resetMessage}
              </p>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setResetOpen(false)}>
                Close
              </Button>
              <Button type="submit" disabled={resetLoading}>
                {resetLoading && <Loader2 className="size-4 animate-spin" />}
                Send Recovery Link
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

type IntegrationId = "youtube" | "serpapi" | "apify" | "gemini" | "n8n" | "turnstile" | "telegram";

interface SettingsViewProps {
  envStatus: EnvStatus;
  youtubeApiKey: string;
  setYoutubeApiKey: (val: string) => void;
  serpApiKey: string;
  setSerpApiKey: (val: string) => void;
  apifyToken: string;
  setApifyToken: (val: string) => void;
  geminiKey: string;
  setGeminiKey: (val: string) => void;
  complianceMode: string;
  onComplianceChange: (mode: string) => void;
}

export function SettingsView({
  envStatus,
  youtubeApiKey,
  setYoutubeApiKey,
  serpApiKey,
  setSerpApiKey,
  apifyToken,
  setApifyToken,
  geminiKey,
  setGeminiKey,
  complianceMode,
  onComplianceChange,
}: SettingsViewProps) {
  const [activeId, setActiveId] = useState<IntegrationId | null>(null);
  const [testingAlert, setTestingAlert] = useState(false);
  const [alertFeedback, setAlertFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSendTestAlert() {
    setTestingAlert(true);
    setAlertFeedback(null);
    try {
      const res = await fetch("/api/alerts/test", { method: "POST" });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        setAlertFeedback({ ok: true, text: "Test alert dispatched to all configured Telegram chat IDs." });
      } else {
        setAlertFeedback({ ok: false, text: data.error || "Failed to send test alert." });
      }
    } catch {
      setAlertFeedback({ ok: false, text: "Network error sending test alert." });
    } finally {
      setTestingAlert(false);
    }
  }

  const integrations: {
    id: IntegrationId;
    name: string;
    subtitle: string;
    envKey: string;
    configured: boolean;
    sessionValue?: string;
    onSessionChange?: (val: string) => void;
    placeholder?: string;
    icon: React.ComponentType<{ className?: string }>;
    docsNote: string;
  }[] = [
    {
      id: "youtube",
      name: "YouTube Data API v3",
      subtitle: "10,000 quota units/day free",
      envKey: "YOUTUBE_API_KEY",
      configured: Boolean(envStatus.youtube),
      sessionValue: youtubeApiKey,
      onSessionChange: setYoutubeApiKey,
      placeholder: "AIza...",
      icon: Video,
      docsNote: "Used by lead-forge-engine/run_discovery.py for live creator channel discovery and email extraction.",
    },
    {
      id: "serpapi",
      name: "Google Search (SerpApi)",
      subtitle: "250 searches/mo free",
      envKey: "SERPAPI_API_KEY",
      configured: Boolean(envStatus.serpapi),
      sessionValue: serpApiKey,
      onSessionChange: setSerpApiKey,
      placeholder: "SerpApi key...",
      icon: Globe,
      docsNote: "Optional session override or .env key for web search enrichment.",
    },
    {
      id: "apify",
      name: "Instagram (Apify)",
      subtitle: "$5/mo free credit",
      envKey: "APIFY_API_TOKEN",
      configured: Boolean(envStatus.apify),
      sessionValue: apifyToken,
      onSessionChange: setApifyToken,
      placeholder: "apify_api_...",
      icon: AtSign,
      docsNote: "Powers Instagram actor runs when Instagram discovery is enabled.",
    },
    {
      id: "gemini",
      name: "Gemini AI",
      subtitle: "Free tier in Google AI Studio",
      envKey: "GEMINI_API_KEY",
      configured: Boolean(envStatus.gemini),
      sessionValue: geminiKey,
      onSessionChange: setGeminiKey,
      placeholder: "AIza...",
      icon: Sparkles,
      docsNote: "Optional LLM enrichment and outreach personalization key.",
    },
    {
      id: "n8n",
      name: "n8n Automation",
      subtitle: "Pitch & booking webhooks",
      envKey: "N8N_PITCH_WEBHOOK_URL / N8N_BOOKING_WEBHOOK_URL",
      configured: Boolean(envStatus.n8n),
      icon: Workflow,
      docsNote: "Configure webhook URLs in .env to dispatch live pitch and booking payloads to n8n workflows.",
    },
    {
      id: "turnstile",
      name: "Cloudflare Turnstile",
      subtitle: "Bot protection on /login & forms",
      envKey: "TURNSTILE_SECRET_KEY + NEXT_PUBLIC_TURNSTILE_SITE_KEY",
      configured: Boolean(envStatus.turnstile),
      icon: Bot,
      docsNote: "Skipped locally when unset; required on public deployments to verify login and booking submissions.",
    },
    {
      id: "telegram",
      name: "Telegram Alerts",
      subtitle: "Instant ops & error notifications",
      envKey: "TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID",
      configured: Boolean(envStatus.telegram),
      icon: Bell,
      docsNote: "Sends real-time alerts for admin logins, scrape completions/failures, team changes, and bookings.",
    },
  ];

  const activeIntegration = integrations.find((item) => item.id === activeId) ?? null;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {integrations.map((item) => {
          const Icon = item.icon;
          const hasOverride = Boolean(item.sessionValue?.trim());
          const statusLabel = item.configured
            ? "Configured in .env"
            : hasOverride
              ? "Session Override"
              : "Not Configured";

          return (
            <Card
              key={item.id}
              onClick={() => setActiveId(item.id)}
              className="cursor-pointer justify-between transition-all hover:border-primary/60 hover:bg-accent/20"
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <CardTitle className="truncate text-sm">{item.name}</CardTitle>
                      <CardDescription className="truncate text-xs">{item.subtitle}</CardDescription>
                    </div>
                  </div>
                  <Badge variant={item.configured || hasOverride ? "emerald" : "outline"} className="shrink-0 text-[10px]">
                    {statusLabel}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="flex items-center justify-between pt-0 text-xs text-muted-foreground">
                <code className="truncate font-mono text-[11px]">{item.envKey.split(" ")[0]}</code>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveId(item.id);
                  }}
                >
                  <Settings2 className="size-3.5" />
                  Configure
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Appearance &amp; Compliance</CardTitle>
          <CardDescription>UI theme mode and data retention policy.</CardDescription>
        </CardHeader>
        <Separator />
        <CardContent className="grid gap-4 pt-4 sm:grid-cols-2 sm:items-center">
          <div className="rounded-xl border border-border bg-muted/30 p-4 text-xs text-muted-foreground">
            Theme mode (Light / Dark) is controlled globally from the Top Navbar toggle and persisted across all
            workspace pages.
          </div>
          <div className="grid gap-2">
            <Label>Compliance Mode</Label>
            <Select value={complianceMode} onValueChange={onComplianceChange}>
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

      <Dialog
        open={Boolean(activeIntegration)}
        onOpenChange={(open) => {
          if (!open) {
            setActiveId(null);
            setAlertFeedback(null);
          }
        }}
      >
        {activeIntegration && (
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <activeIntegration.icon className="size-4 text-primary" />
                {activeIntegration.name}
              </DialogTitle>
              <DialogDescription>{activeIntegration.docsNote}</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4">
              <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs">
                <span className="text-muted-foreground">Environment Variable</span>
                <code className="font-mono text-[11px]">{activeIntegration.envKey}</code>
              </div>

              {activeIntegration.onSessionChange ? (
                <div className="grid gap-1.5">
                  <Label htmlFor={`modal-key-${activeIntegration.id}`}>Session Override Key (Optional)</Label>
                  <Input
                    id={`modal-key-${activeIntegration.id}`}
                    type="password"
                    placeholder={
                      activeIntegration.configured
                        ? "Loaded from .env (paste to override in this browser session)"
                        : activeIntegration.placeholder
                    }
                    value={activeIntegration.sessionValue ?? ""}
                    onChange={(e) => activeIntegration.onSessionChange?.(e.target.value)}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Session overrides are kept in browser memory only and never persisted to the database.
                  </p>
                </div>
              ) : (
                <p className="rounded-lg border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
                  Managed server-side via <code className="font-mono">.env</code> / hosting environment variables for
                  security. Restart the server after updating <code className="font-mono">.env</code>.
                </p>
              )}
              {activeIntegration.id === "telegram" && (
                <div className="space-y-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={testingAlert}
                    onClick={() => void handleSendTestAlert()}
                    className="w-full"
                  >
                    {testingAlert ? <Loader2 className="size-3.5 animate-spin" /> : <Bell className="size-3.5" />}
                    Send Test Alert
                  </Button>
                  {alertFeedback && (
                    <p
                      className={`rounded-lg border px-3 py-2 text-xs ${
                        alertFeedback.ok
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "border-destructive/40 bg-destructive/10 text-destructive"
                      }`}
                    >
                      {alertFeedback.text}
                    </p>
                  )}
                </div>
              )}
            </div>
            <DialogFooter>
              <Button
                type="button"
                onClick={() => {
                  setActiveId(null);
                  setAlertFeedback(null);
                }}
              >
                Done
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
