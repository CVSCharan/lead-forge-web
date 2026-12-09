import { NextResponse } from "next/server";
import { type ClientDetails, getAllLeads, type LeadStatus, updateLeadRecord } from "@/lib/storage";

export async function GET() {
  const leads = await getAllLeads();
  return NextResponse.json({ ok: true, leads });
}

export async function PATCH(req: Request) {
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
