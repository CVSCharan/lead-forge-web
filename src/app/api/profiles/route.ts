import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { DEFAULT_PROFILES } from "@/lib/default-profiles";

export async function GET() {
  try {
    const examplesDir = path.resolve(process.cwd(), "..", "docs", "lead-forge", "schemas", "examples");
    const files = await fs.readdir(examplesDir);
    const profiles = [];

    for (const file of files.filter((f) => f.endsWith(".json"))) {
      const raw = await fs.readFile(path.join(examplesDir, file), "utf-8");
      profiles.push(JSON.parse(raw));
    }

    return NextResponse.json({ ok: true, profiles: profiles.length > 0 ? profiles : DEFAULT_PROFILES });
  } catch {
    return NextResponse.json({ ok: true, profiles: DEFAULT_PROFILES });
  }
}
