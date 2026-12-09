import { NextResponse } from "next/server";
import { getCurrentRole } from "@/lib/auth";
import { getEnvStatus } from "@/lib/env";

export async function GET() {
  const role = await getCurrentRole();
  if (role !== "admin") {
    return NextResponse.json({ ok: false, error: "Forbidden: Admin role required." }, { status: 403 });
  }
  const status = await getEnvStatus();
  return NextResponse.json({ ok: true, status });
}
