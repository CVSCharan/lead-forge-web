"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { Bell, CheckCircle2, Loader2, RefreshCw, ScrollText, Send, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

interface AlertLogItem {
  id: string;
  event: string;
  actor: string;
  severity: "info" | "warn" | "error";
  summary: string;
  created_at: string;
}

export function AlertsBell({ isDemo }: { isDemo: boolean }) {
  const [open, setOpen] = useState(false);
  const [alerts, setAlerts] = useState<AlertLogItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const loadAlerts = useCallback(async () => {
    if (isDemo) return;
    setLoading(true);
    try {
      const res = await fetch("/api/audit-logs?limit=60", { cache: "no-store" });
      const data = (await res.json()) as { ok?: boolean; events?: AlertLogItem[] };
      if (res.ok && data.ok && data.events) {
        setAlerts(data.events.filter((e) => e.event.startsWith("alert.")));
      }
    } finally {
      setLoading(false);
    }
  }, [isDemo]);

  async function handleSendTest() {
    setSendingTest(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/alerts/test", { method: "POST" });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        setFeedback({ ok: true, text: "Live Telegram test alert sent!" });
        await loadAlerts();
      } else {
        setFeedback({ ok: false, text: data.error || "Failed to send test alert." });
      }
    } catch {
      setFeedback({ ok: false, text: "Network error sending test alert." });
    } finally {
      setSendingTest(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setFeedback(null);
          void loadAlerts();
        }
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="relative size-8"
          aria-label="Telegram Alert History"
          title="Telegram Alert History"
        >
          <Bell className="size-4" />
          {!isDemo && <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-emerald-500" />}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Bell className="size-4 text-primary" />
            Telegram Alert History
          </DialogTitle>
          <DialogDescription>
            Recent operational notifications dispatched to your configured Telegram chat IDs.
          </DialogDescription>
        </DialogHeader>

        {isDemo ? (
          <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-600 dark:text-amber-400">
            <ShieldAlert className="size-4 shrink-0" />
            Alert delivery logs and test triggers are restricted to Workspace Admins.
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={sendingTest}
                onClick={() => void handleSendTest()}
              >
                {sendingTest ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
                Send Live Test Alert
              </Button>
              <Button type="button" size="sm" variant="ghost" disabled={loading} onClick={() => void loadAlerts()}>
                <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
                Refresh
              </Button>
            </div>

            {feedback && (
              <div
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                  feedback.ok
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "border-destructive/40 bg-destructive/10 text-destructive"
                }`}
              >
                <CheckCircle2 className="size-4 shrink-0" />
                <span>{feedback.text}</span>
              </div>
            )}

            {loading && alerts.length === 0 ? (
              <div className="space-y-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="rounded-xl border border-border p-3 space-y-2">
                    <Skeleton className="h-3.5 w-32" />
                    <Skeleton className="h-3 w-56" />
                  </div>
                ))}
              </div>
            ) : alerts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                No Telegram alerts recorded in this instance yet. Click <strong>Send Live Test Alert</strong> above to
                dispatch one now.
              </div>
            ) : (
              <div className="space-y-2">
                {alerts.slice(0, 12).map((a) => (
                  <div key={a.id} className="rounded-xl border border-border bg-card/60 p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Badge
                          variant={
                            a.severity === "error" ? "destructive" : a.severity === "warn" ? "amber" : "emerald"
                          }
                          className="text-[10px] uppercase"
                        >
                          {a.event === "alert.telegram_failed" ? "Failed" : "Sent"}
                        </Badge>
                        <span className="truncate font-medium">{a.summary}</span>
                      </div>
                    </div>
                    <div className="font-mono text-[10px] text-muted-foreground">
                      {a.created_at.slice(0, 19).replace("T", " ")} UTC
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <DialogFooter className="sm:justify-between">
          <Button asChild variant="ghost" size="sm" onClick={() => setOpen(false)}>
            <Link href="/?tab=audit">
              <ScrollText className="size-3.5" />
              View All Audit Logs
            </Link>
          </Button>
          <Button type="button" size="sm" onClick={() => setOpen(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
