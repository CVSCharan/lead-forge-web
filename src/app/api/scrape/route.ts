import { execFile } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { NextResponse } from "next/server";
import { sendTelegramAlert } from "@/lib/alerts";
import { logAuditEvent } from "@/lib/audit";
import { getCurrentRole, getCurrentSessionEmail } from "@/lib/auth";
import { parseCsv } from "@/lib/csv";
import { loadEngineDotEnv } from "@/lib/env";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getAllRuns, saveScrapeRun, type StoredLead, upsertScrapedLeads } from "@/lib/storage";

const execFileAsync = promisify(execFile);

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`scrape:${ip}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: `Rate limit exceeded. Try again in ${rl.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let tmpProfilePath: string | null = null;
  const runId = crypto.randomUUID();
  const now = new Date().toISOString();

  try {
    const body = (await req.json()) as {
      profile?: {
        niche_id?: string;
        display_name?: string;
        location?: { city?: string };
        platforms?: Record<string, boolean>;
        keywords?: string[];
      };
      dryRun?: boolean;
      youtubeApiKey?: string;
      serpApiKey?: string;
      apifyToken?: string;
    };

    if (!body.profile) {
      return NextResponse.json({ ok: false, error: "Missing profile configuration." }, { status: 400 });
    }

    const role = await getCurrentRole();
    if (role === "demo" && !body.dryRun) {
      return NextResponse.json(
        { ok: false, error: "Forbidden: Demo accounts can only run Dry-Run quota previews." },
        { status: 403 }
      );
    }

    const engineDir = path.resolve(process.cwd(), "..", "lead-forge-engine");
    const scriptPath = path.join(engineDir, "run_discovery.py");
    const venvPython = path.join(engineDir, ".venv", "bin", "python");
    const outCsvPath = path.join(engineDir, "leads.csv");

    const hasLocalEngine = await fs
      .access(scriptPath)
      .then(() => true)
      .catch(() => false);

    if (!hasLocalEngine) {
      const scrapeWebhook = process.env.N8N_SCRAPE_WEBHOOK_URL?.trim();
      if (scrapeWebhook) {
        const upstream = await fetch(scrapeWebhook, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ run_id: runId, profile: body.profile, dryRun: Boolean(body.dryRun) }),
        });
        if (!upstream.ok) {
          return NextResponse.json({ ok: false, error: "Upstream n8n scrape webhook failed." }, { status: 502 });
        }
        return NextResponse.json({
          ok: true,
          mode: "n8n",
          run_id: runId,
          logs: "Dispatched discovery job to N8N_SCRAPE_WEBHOOK_URL.",
        });
      }
      return NextResponse.json(
        {
          ok: false,
          error:
            "Hosted mode: Python engine is local-only. Configure N8N_SCRAPE_WEBHOOK_URL or run lead-forge-engine locally.",
        },
        { status: 501 }
      );
    }

    let pythonBin = "python3";
    try {
      await fs.access(venvPython);
      pythonBin = venvPython;
    } catch {
      // fall back to system python3
    }

    tmpProfilePath = path.join(os.tmpdir(), `lead-forge-profile-${Date.now()}.json`);
    await fs.writeFile(tmpProfilePath, JSON.stringify(body.profile, null, 2), "utf-8");

    const args = [scriptPath, "--profile", tmpProfilePath, "--out", outCsvPath];
    if (body.dryRun) {
      args.push("--dry-run");
    }

    const engineDotEnv = await loadEngineDotEnv();
    const env = { ...engineDotEnv, ...process.env };
    if (body.youtubeApiKey && body.youtubeApiKey.trim()) {
      env.YOUTUBE_API_KEY = body.youtubeApiKey.trim();
    }
    if (body.serpApiKey && body.serpApiKey.trim()) {
      env.SERPAPI_API_KEY = body.serpApiKey.trim();
    }
    if (body.apifyToken && body.apifyToken.trim()) {
      env.APIFY_API_TOKEN = body.apifyToken.trim();
    }

    const { stdout, stderr } = await execFileAsync(pythonBin, args, {
      cwd: engineDir,
      env,
      timeout: 300000,
    });

    const quotaMatch = (stderr + "\n" + stdout).match(/total=(\d+)\//);
    const quotaUsed = quotaMatch ? Number(quotaMatch[1]) : 0;

    let leads: StoredLead[] = [];
    let csvRows: Record<string, string>[] = [];
    if (!body.dryRun) {
      try {
        const csvRaw = await fs.readFile(outCsvPath, "utf-8");
        csvRows = parseCsv(csvRaw);
        leads = await upsertScrapedLeads(csvRows, {
          run_id: runId,
          niche_id: body.profile.niche_id || "custom",
          city: body.profile.location?.city || "",
        });
      } catch {
        leads = [];
      }
    }

    await saveScrapeRun({
      id: runId,
      niche_id: body.profile.niche_id || "custom",
      display_name: body.profile.display_name || "Custom Niche",
      city: body.profile.location?.city || "",
      mode: body.dryRun ? "dry_run" : "live",
      platforms: body.profile.platforms ?? {},
      keywords: body.profile.keywords ?? [],
      leads_found: csvRows.length,
      reachable_count: csvRows.filter((r) => r.email || r.whatsapp || r.ig_handle).length,
      quota_used: quotaUsed,
      status: "completed",
      created_at: now,
    });

    const runs = await getAllRuns();
    const actor = (await getCurrentSessionEmail()) || role;
    const modeLabel = body.dryRun ? "dry-run" : "live";
    await Promise.all([
      logAuditEvent({
        event: "scrape.completed",
        actor,
        severity: "info",
        summary: `${body.profile.display_name || "Custom Niche"} (${modeLabel}): ${csvRows.length} leads, ${quotaUsed} quota units`,
      }),
      ...(body.dryRun
        ? []
        : [
            sendTelegramAlert({
              title: "Scrape Run Completed",
              severity: "info",
              fields: {
                Niche: body.profile.display_name || "Custom Niche",
                Leads: csvRows.length,
                Quota: `${quotaUsed}u`,
              },
              actionPath: "/?tab=history",
            }),
          ]),
    ]);

    return NextResponse.json({
      ok: true,
      runId,
      dryRun: Boolean(body.dryRun),
      stdout,
      stderr,
      leads,
      runs,
    });
  } catch (err: unknown) {
    const e = err as { stdout?: string; stderr?: string; message?: string };
    const errMsg = e.stderr || e.message || "Scraper execution failed.";
    await Promise.all([
      logAuditEvent({
        event: "scrape.failed",
        actor: "system",
        severity: "error",
        summary: errMsg.slice(0, 220),
      }),
      sendTelegramAlert({
        title: "Scrape Run Failed",
        severity: "error",
        fields: { Error: errMsg.slice(0, 300) },
        actionPath: "/?tab=audit",
      }),
    ]);
    return NextResponse.json(
      {
        ok: false,
        error: errMsg,
        stdout: e.stdout ?? "",
        stderr: e.stderr ?? "",
      },
      { status: 500 }
    );
  } finally {
    if (tmpProfilePath) {
      await fs.unlink(tmpProfilePath).catch(() => {});
    }
  }
}
