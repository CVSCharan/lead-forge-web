import { NextResponse } from "next/server";
import { getEnvStatus } from "@/lib/env";

export async function GET() {
  const status = await getEnvStatus();
  return NextResponse.json({ ok: true, status });
}
