import fs from "node:fs/promises";
import path from "node:path";
import { type NicheProfile, ScraperConsole } from "@/components/ScraperConsole";
import { getCurrentRole, maskLeadForDemo } from "@/lib/auth";
import { listAllBrandKits } from "@/lib/brandkits";
import { DEFAULT_PROFILES } from "@/lib/default-profiles";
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
    return profiles.length > 0 ? profiles : DEFAULT_PROFILES;
  } catch {
    return DEFAULT_PROFILES;
  }
}

export default async function HomePage() {
  const [profiles, leads, runs, sampleKits, envStatus, role] = await Promise.all([
    loadInitialProfiles(),
    getAllLeads(),
    getAllRuns(),
    listAllBrandKits(),
    getEnvStatus(),
    getCurrentRole(),
  ]);

  const visibleLeads = role === "demo" ? leads.map(maskLeadForDemo) : leads;

  return (
    <ScraperConsole
      initialProfiles={profiles}
      initialLeads={visibleLeads}
      initialRuns={runs}
      sampleKits={sampleKits}
      envStatus={envStatus}
      role={role}
    />
  );
}
