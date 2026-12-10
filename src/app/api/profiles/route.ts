import { NextResponse } from "next/server";
import { getAllRuns } from "@/lib/storage";

export async function GET() {
  try {
    const runs = await getAllRuns();
    const seen = new Set<string>();
    const profiles = [];

    for (const r of runs) {
      if (!r.niche_id || seen.has(r.niche_id)) continue;
      seen.add(r.niche_id);
      profiles.push({
        version: "1.0.0",
        niche_id: r.niche_id,
        display_name: r.display_name || r.niche_id,
        location: { city: r.city || "", region: "", country: "India" },
        keywords: Array.isArray(r.keywords) ? r.keywords : [],
        platforms: r.platforms ?? { youtube: true },
      });
    }

    return NextResponse.json({ ok: true, profiles });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to load previous searches." },
      { status: 500 }
    );
  }
}
