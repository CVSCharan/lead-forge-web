import { NextResponse } from "next/server";
import { getCurrentRole } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getLeadById, updateLeadRecord } from "@/lib/storage";

export async function POST(req: Request) {
  const role = await getCurrentRole();
  if (role !== "admin") {
    return NextResponse.json({ ok: false, error: "Forbidden: Admin role required." }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`pitch:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: `Too many requests. Try again in ${rl.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const body = (await req.json()) as { lead_id?: string; custom_note?: string };
    if (!body.lead_id) {
      return NextResponse.json({ ok: false, error: "Missing lead_id." }, { status: 400 });
    }

    const lead = await getLeadById(body.lead_id);
    if (!lead) {
      return NextResponse.json({ ok: false, error: "Lead not found." }, { status: 404 });
    }

    const payload = {
      event: "lead.pitch_requested",
      lead_id: lead.id,
      niche_id: lead.niche_id,
      name: lead.band_name,
      qualification_score: lead.qualification_score,
      pitch_angle: lead.pitch_angle || (lead.has_link_in_bio ? "new_site" : "upgrade_site"),
      website_url: lead.website_url || "",
      website_status: lead.website_status || "",
      fired_signals: lead.fired_signals ?? [],
      contacts: {
        email: lead.email || null,
        email_type: lead.email_type || null,
        whatsapp: lead.whatsapp || null,
        ig_handle: lead.ig_handle || null,
        youtube_channel_id: lead.youtube_channel_id || null,
        yt_subs: lead.yt_subs,
      },
      enrichment: lead.enrichment ?? {},
      custom_note: body.custom_note || "",
    };

    const webhookUrl = process.env.N8N_PITCH_WEBHOOK_URL?.trim();
    if (webhookUrl) {
      const upstream = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!upstream.ok) {
        return NextResponse.json({ ok: false, error: "Upstream n8n pitch webhook failed." }, { status: 502 });
      }
      if (lead.status === "not_converted") {
        await updateLeadRecord(lead.id, { status: "contacted" });
      }
      return NextResponse.json({ ok: true, mode: "n8n", lead_id: lead.id });
    }

    return NextResponse.json({
      ok: true,
      mode: "preview",
      lead_id: lead.id,
      payload,
      message: "N8N_PITCH_WEBHOOK_URL not configured — returning universal pitch payload.",
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request payload." }, { status: 400 });
  }
}
