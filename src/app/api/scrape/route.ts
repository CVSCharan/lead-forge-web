import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { NextResponse } from "next/server";
import { parseCsv } from "@/lib/csv";
import { loadEngineDotEnv } from "@/lib/env";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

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
  try {
    const body = (await req.json()) as {
      profile?: Record<string, unknown>;
      dryRun?: boolean;
      youtubeApiKey?: string;
    };

    if (!body.profile) {
      return NextResponse.json({ ok: false, error: "Missing profile configuration." }, { status: 400 });
    }

    const engineDir = path.resolve(process.cwd(), "..", "lead-forge-engine");
    const scriptPath = path.join(engineDir, "run_discovery.py");
    const venvPython = path.join(engineDir, ".venv", "bin", "python");
    const outCsvPath = path.join(engineDir, "leads.csv");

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

    const { stdout, stderr } = await execFileAsync(pythonBin, args, {
      cwd: engineDir,
      env,
      timeout: 120000,
    });

    let leads: Record<string, string>[] = [];
    if (!body.dryRun) {
      try {
        const csvRaw = await fs.readFile(outCsvPath, "utf-8");
        leads = parseCsv(csvRaw);
      } catch {
        leads = [];
      }
    }

    return NextResponse.json({
      ok: true,
      dryRun: Boolean(body.dryRun),
      stdout,
      stderr,
      leads,
    });
  } catch (err: unknown) {
    const e = err as { stdout?: string; stderr?: string; message?: string };
    return NextResponse.json(
      {
        ok: false,
        error: e.stderr || e.message || "Scraper execution failed.",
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
