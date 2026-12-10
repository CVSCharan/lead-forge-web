import { NextResponse } from "next/server";
import { getCurrentRole, maskLeadForDemo } from "@/lib/auth";
import {
  type ClientDetails,
  createLeadRecord,
  getAllLeads,
  type LeadStatus,
  queryLeads,
  updateLeadRecord,
} from "@/lib/storage";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const role = await getCurrentRole();

  if (searchParams.has("page") || searchParams.has("limit")) {
    const result = await queryLeads({
      page: Number(searchParams.get("page") || 1),
      limit: Number(searchParams.get("limit") || 24),
      search: searchParams.get("search") || undefined,
      status: searchParams.get("status") || undefined,
      run_id: searchParams.get("run_id") || undefined,
      pitch_angle: searchParams.get("pitch_angle") || undefined,
      contact: searchParams.get("contact") || undefined,
      website_gap_only: searchParams.get("website_gap_only") === "true",
      min_score: searchParams.has("min_score") ? Number(searchParams.get("min_score")) : undefined,
      max_score: searchParams.has("max_score") ? Number(searchParams.get("max_score")) : undefined,
      date_from: searchParams.get("date_from") || undefined,
      date_to: searchParams.get("date_to") || undefined,
      sort: (searchParams.get("sort") as "score_desc" | "score_asc" | "subs_desc" | "newest") || "score_desc",
    });
    return NextResponse.json({
      ok: true,
      role,
      ...result,
      leads: role === "demo" ? result.leads.map(maskLeadForDemo) : result.leads,
    });
  }

  const leads = await getAllLeads();
  return NextResponse.json({
    ok: true,
    role,
    leads: role === "demo" ? leads.map(maskLeadForDemo) : leads,
  });
}

export async function PATCH(req: Request) {
  const role = await getCurrentRole();
  if (role !== "admin") {
    return NextResponse.json({ ok: false, error: "Forbidden: Admin role required to modify leads." }, { status: 403 });
  }
  try {
    const body = (await req.json()) as {
      id?: string;
      ids?: string[];
      status?: LeadStatus;
      follow_up_date?: string;
      notes?: string;
      client_details?: ClientDetails;
    };

    if (body.ids && body.ids.length > 0 && body.status) {
      const updated = [];
      for (const id of body.ids) {
        const res = await updateLeadRecord(id, { status: body.status });
        if (res) updated.push(res);
      }
      return NextResponse.json({ ok: true, updated });
    }

    if (!body.id) {
      return NextResponse.json({ ok: false, error: "Missing lead id." }, { status: 400 });
    }

    const updated = await updateLeadRecord(body.id, {
      status: body.status,
      follow_up_date: body.follow_up_date,
      notes: body.notes,
      client_details: body.client_details,
    });

    if (!updated) {
      return NextResponse.json({ ok: false, error: "Lead not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, lead: updated });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid update payload." }, { status: 400 });
  }
}

export async function POST(req: Request) {
  const role = await getCurrentRole();
  if (role !== "admin") {
    return NextResponse.json({ ok: false, error: "Forbidden: Admin role required to add leads." }, { status: 403 });
  }
  try {
    const body = (await req.json()) as {
      band_name?: string;
      city?: string;
      niche_id?: string;
      email?: string;
      whatsapp?: string;
      ig_handle?: string;
      website_url?: string;
      notes?: string;
    };
    if (!body.band_name?.trim()) {
      return NextResponse.json({ ok: false, error: "Lead name is required." }, { status: 400 });
    }
    const lead = await createLeadRecord({
      band_name: body.band_name,
      city: body.city,
      niche_id: body.niche_id,
      email: body.email,
      whatsapp: body.whatsapp,
      ig_handle: body.ig_handle,
      website_url: body.website_url,
      notes: body.notes,
    });
    return NextResponse.json({ ok: true, lead });
  } catch {
    return NextResponse.json({ ok: false, error: "Could not create lead." }, { status: 400 });
  }
}
