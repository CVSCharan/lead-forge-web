import fs from "node:fs/promises";
import path from "node:path";
import { type NicheProfile, ScraperConsole } from "@/components/ScraperConsole";
import { listAllBrandKits } from "@/lib/brandkits";
import { getEnvStatus } from "@/lib/env";
import { getAllLeads, getAllRuns } from "@/lib/storage";

export const dynamic = "force-dynamic";

async function loadInitialProfiles(): Promise<NicheProfile[]> {
  try {
    const dir = path.resolve(process.cwd(), "..", "docs", "lead-forge", "schemas", "examples");
    const files = await fs.readdir(dir);
    const profiles: NicheProfile[] = [];
    for (const file of files.filter((f) => f.endsWith(".json")).sort()) {
      const raw = await fs.readFile(path.join(dir, file), "utf-8");
      profiles.push(JSON.parse(raw) as NicheProfile);
    }
    return profiles;
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const [profiles, leads, runs, sampleKits, envStatus] = await Promise.all([
    loadInitialProfiles(),
    getAllLeads(),
    getAllRuns(),
    listAllBrandKits(),
    getEnvStatus(),
  ]);

  return (
    <ScraperConsole
      initialProfiles={profiles}
      initialLeads={leads}
      initialRuns={runs}
      sampleKits={sampleKits}
      envStatus={envStatus}
    />
  );
}
