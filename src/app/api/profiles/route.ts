import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const examplesDir = path.resolve(process.cwd(), "..", "docs", "lead-forge", "schemas", "examples");
    const files = await fs.readdir(examplesDir);
    const profiles = [];

    for (const file of files.filter((f) => f.endsWith(".json"))) {
      const raw = await fs.readFile(path.join(examplesDir, file), "utf-8");
      profiles.push(JSON.parse(raw));
    }

    return NextResponse.json({ ok: true, profiles });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to load niche profiles." },
      { status: 500 }
    );
  }
}
