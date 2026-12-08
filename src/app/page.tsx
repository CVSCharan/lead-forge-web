import fs from "node:fs/promises";
import path from "node:path";
import { parseCsv } from "@/lib/csv";
import { getEnvStatus } from "@/lib/env";
import { type NicheProfile, ScraperConsole } from "@/components/ScraperConsole";
import { listAllBrandKits } from "@/lib/brandkits";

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

async function loadInitialLeads(): Promise<Record<string, string>[]> {
  try {
    const csvPath = path.resolve(process.cwd(), "..", "lead-forge-engine", "leads.csv");
    const raw = await fs.readFile(csvPath, "utf-8");
    return parseCsv(raw);
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const [profiles, leads, sampleKits, envStatus] = await Promise.all([
    loadInitialProfiles(),
    loadInitialLeads(),
    listAllBrandKits(),
    getEnvStatus(),
  ]);

  return (
    <ScraperConsole
      initialProfiles={profiles}
      initialLeads={leads}
      sampleKits={sampleKits}
      envStatus={envStatus}
    />
  );
}
