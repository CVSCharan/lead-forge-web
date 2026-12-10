import { NextResponse } from "next/server";
import { getAuditEvents, logAuditEvent } from "@/lib/audit";
import { getCurrentRole, getCurrentSessionEmail } from "@/lib/auth";

export async function GET() {
  const role = await getCurrentRole();
  if (role !== "admin") {
    return NextResponse.json({ ok: false, error: "Forbidden: Admin role required." }, { status: 403 });
  }
  const events = await getAuditEvents(150);
  return NextResponse.json({ ok: true, events });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { event?: string; summary?: string };
    const email = (await getCurrentSessionEmail()) || "anonymous";
    await logAuditEvent({
      event: body.event || "client.error",
      actor: email,
      severity: "error",
      summary: (body.summary || "Client runtime error").slice(0, 300),
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
