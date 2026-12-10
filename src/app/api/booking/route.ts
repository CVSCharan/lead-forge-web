import { NextResponse } from "next/server";
import { sendTelegramAlert } from "@/lib/alerts";
import { logAuditEvent } from "@/lib/audit";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifyTurnstileToken } from "@/lib/turnstile";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`booking:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: `Too many requests. Try again in ${rl.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }
  try {
    const body = (await req.json()) as {
      submission_id?: string;
      lead_slug?: string;
      inquirer_name?: string;
      inquirer_contact?: string;
      event_details?: string;
      turnstileToken?: string;
    };

    if (!(await verifyTurnstileToken(body.turnstileToken, ip))) {
      return NextResponse.json({ ok: false, error: "Bot verification failed." }, { status: 400 });
    }

    if (!body.submission_id || !body.lead_slug || !body.inquirer_name || !body.inquirer_contact) {
      return NextResponse.json({ ok: false, error: "Missing required booking fields." }, { status: 400 });
    }

    const webhookUrl = process.env.N8N_BOOKING_WEBHOOK_URL;
    if (webhookUrl) {
      const upstream = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!upstream.ok) {
        await logAuditEvent({
          event: "booking.webhook_failed",
          actor: body.inquirer_contact,
          severity: "error",
          summary: `Booking webhook failed for ${body.lead_slug} (${upstream.status})`,
        });
        return NextResponse.json({ ok: false, error: "Upstream booking webhook failed." }, { status: 502 });
      }
      await Promise.all([
        logAuditEvent({
          event: "booking.submitted",
          actor: body.inquirer_contact,
          severity: "info",
          summary: `Booking inquiry for ${body.lead_slug} by ${body.inquirer_name}`,
        }),
        sendTelegramAlert({
          title: "New Booking Inquiry",
          severity: "info",
          fields: { Lead: body.lead_slug, From: body.inquirer_name, Contact: body.inquirer_contact, Mode: "n8n" },
          actionPath: "/?tab=leads",
        }),
      ]);
      return NextResponse.json({ ok: true, mode: "n8n" });
    }

    await Promise.all([
      logAuditEvent({
        event: "booking.submitted",
        actor: body.inquirer_contact,
        severity: "info",
        summary: `Demo booking inquiry for ${body.lead_slug} by ${body.inquirer_name}`,
      }),
      sendTelegramAlert({
        title: "New Booking Inquiry (Demo)",
        severity: "info",
        fields: { Lead: body.lead_slug, From: body.inquirer_name, Contact: body.inquirer_contact },
        actionPath: "/?tab=leads",
      }),
    ]);

    return NextResponse.json({ ok: true, mode: "demo", submission_id: body.submission_id });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request payload." }, { status: 400 });
  }
}
