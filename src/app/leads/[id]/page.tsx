import { notFound } from "next/navigation";
import { LeadDetailView } from "@/components/LeadDetailView";
import { getCurrentRole, maskLeadForDemo } from "@/lib/auth";
import { getLeadById } from "@/lib/storage";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function LeadDetailPage({ params }: PageProps) {
  const { id } = await params;
  const [lead, role] = await Promise.all([getLeadById(id), getCurrentRole()]);
  if (!lead) notFound();

  const visibleLead = role === "demo" ? maskLeadForDemo(lead) : lead;
  return <LeadDetailView initialLead={visibleLead} role={role} />;
}
