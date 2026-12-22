import { createHmac, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentRole, getCurrentSessionEmail } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

type ScrapeBody = {
  profile?: {
    niche_id?: string;
    display_name?: string;
    location?: { city?: string };
    platforms?: Record<string, boolean>;
    keywords?: string[];
  };
  dryRun?: boolean;
};

function signWebhookPayload(timestamp: string, body: string, secret: string): string {
  return createHmac("sha256", secret).update(`${timestamp}.${body}`, "utf8").digest("hex");
}

export async function POST(req: Request) {
  const role = await getCurrentRole();
  if (role !== "admin" && !(role === "demo" && process.env.DEMO_ENABLED === "true")) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`scrape:${ip}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: `Rate limit exceeded. Try again in ${rl.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const webhookUrl = process.env.N8N_SCRAPE_WEBHOOK_URL?.trim();
  const webhookSecret = process.env.N8N_WEBHOOK_SECRET?.trim();
  if (!webhookUrl || !webhookSecret) {
    return NextResponse.json(
      { ok: false, error: "Scrape dispatch is not configured. Set N8N_SCRAPE_WEBHOOK_URL and N8N_WEBHOOK_SECRET." },
      { status: 503 }
    );
  }

  let parsed: ScrapeBody;
  try {
    parsed = (await req.json()) as ScrapeBody;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  if (!parsed.profile || typeof parsed.profile !== "object") {
    return NextResponse.json({ ok: false, error: "Missing profile configuration." }, { status: 400 });
  }

  const dryRun = Boolean(parsed.dryRun);
  if (role === "demo" && !dryRun) {
    return NextResponse.json(
      { ok: false, error: "Forbidden: Demo accounts can only run Dry-Run quota previews." },
      { status: 403 }
    );
  }

  const runId = randomUUID();
  const payload = JSON.stringify({
    run_id: runId,
    profile: parsed.profile,
    dryRun,
  });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = signWebhookPayload(timestamp, payload, webhookSecret);

  try {
    const upstream = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-LeadForge-Timestamp": timestamp,
        "X-LeadForge-Signature": `sha256=${signature}`,
        "Idempotency-Key": runId,
      },
      body: payload,
      signal: AbortSignal.timeout(8_000),
      cache: "no-store",
    });

    if (!upstream.ok) {
      await logAuditEvent({
        event: "scrape.dispatch_failed",
        actor: (await getCurrentSessionEmail()) || "system",
        severity: "error",
        summary: `n8n webhook returned HTTP ${upstream.status}`,
      });
      return NextResponse.json(
        { ok: false, error: `Scrape dispatch failed (upstream HTTP ${upstream.status}).` },
        { status: 502 }
      );
    }

    const upstreamResult = await upstream.json().catch(() => null);
    await logAuditEvent({
      event: "scrape.dispatched",
      actor: (await getCurrentSessionEmail()) || "system",
      severity: "info",
      summary: `${parsed.profile.display_name || "Custom Niche"} (${dryRun ? "dry-run" : "live"}): dispatched run ${runId} to n8n`,
    });

    return NextResponse.json(
      {
        ok: true,
        mode: "n8n",
        accepted: true,
        run_id: runId,
        dryRun,
        message: "Discovery job dispatched to the engine worker.",
        upstream: upstreamResult,
      },
      { status: 202 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown dispatch error";
    await logAuditEvent({
      event: "scrape.dispatch_failed",
      actor: (await getCurrentSessionEmail()) || "system",
      severity: "error",
      summary: message.slice(0, 220),
    });
    return NextResponse.json(
      { ok: false, error: "Could not reach the scrape webhook. Check n8n availability and configuration." },
      { status: 502 }
    );
  }
}
