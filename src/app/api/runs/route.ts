import { NextResponse } from "next/server";
import { getAllRuns } from "@/lib/storage";

export async function GET() {
  const runs = await getAllRuns();
  return NextResponse.json({ ok: true, runs });
}
