import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { parseCsv } from "@/lib/csv";

export async function GET() {
  try {
    const csvPath = path.resolve(process.cwd(), "..", "lead-forge-engine", "leads.csv");
    const raw = await fs.readFile(csvPath, "utf-8");
    const leads = parseCsv(raw);
    return NextResponse.json({ ok: true, leads });
  } catch {
    return NextResponse.json({ ok: true, leads: [] });
  }
}
